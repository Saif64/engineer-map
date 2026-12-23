== threads | 1 | Processes and threads
what: A **process** is a running program with its own private memory. A **thread** is one line of work inside it. Threads in the same process share memory, so they cooperate quickly and corrupt each other easily.
A machine has only a few CPU cores. The operating system gives each thread a tiny slice of time, then switches to another. **Concurrency** is juggling many tasks. **Parallelism** is running them at the same instant on different cores.
Most servers keep a fixed **thread pool**. When every thread is busy, new requests wait in line.
know: The main thread of a mobile app must never block, or the screen freezes. A server has the same problem at a bigger scale: block every worker thread and the whole service freezes for everyone.
ai: It adds more threads to fix slowness. If those threads are all waiting on the database, more of them only builds a longer queue at the database.
do: Write a tiny server with a pool of 4 workers where each request sleeps for 1 second. Send 20 requests at once. Predict how long the last one takes, then measure and explain the gap.
q: A server has 200 worker threads. Every request waits 2 seconds on a slow partner. How many requests per second can it finish, and what happens past that?
a: 200 threads ÷ 2 seconds = 100 requests per second. Past that, requests wait for a free thread, so latency climbs while the CPU sits almost idle. Low CPU with rising latency is the classic sign of threads stuck waiting.
got: You can look at "CPU 8%, latency 9 seconds" and explain how both are true at once.
ref: Operating Systems: Three Easy Pieces (free book) | https://pages.cs.wisc.edu/~remzi/OSTEP/
ref: Little's law, explained | https://en.wikipedia.org/wiki/Little%27s_law
seq: A Request_A user; B Request_B user; W Only_worker cpu; D Database database
A>W GET /history :: One worker thread picks up request A. It is now taken.
W>D slow query :: The worker asks the database and waits. It does no work while waiting, but nobody else can use it.
B>W GET /balance :: Request B arrives. It's a tiny request, but there is no free worker.
B# waiting in line :: B is now slow because of A. The CPU is idle the whole time.
D>W rows :: The database finally answers.
W>A 200 OK :: A is done and the worker is free.
W>B 200 OK :: Only now does B get served. Its latency was mostly queueing, not work.

== io | 1 | Blocking and non-blocking I/O
what: **I/O** means waiting for something outside the CPU: a disk, a database, another service. Most backend work is waiting.
**Blocking** style parks one thread per waiting request. It's simple to read, and each parked thread costs memory. **Non-blocking** style uses a few threads and an **event loop**: start the wait, go do something else, and come back when the answer arrives.
Non-blocking doesn't make one request faster. It lets the same machine hold many more waiting requests.
know: `await` in a mobile app is exactly this. The UI thread starts a network call, keeps drawing frames, and picks the result up later. Heavy JSON parsing on that thread still freezes it, and the same is true on a server's event loop.
ai: It puts a blocking call, such as a file read, a slow hash or an old database driver, inside an event loop. Tests pass because there's one user. In production one slow call stalls every user on that loop.
do: In any event-loop server, add an endpoint that computes for 3 seconds and one that returns instantly. Call the slow one, then the fast one. Watch the fast one hang, then move the slow work to a worker and measure again.
q: Your service spends its time resizing images. Will switching to non-blocking I/O help?
a: No. Resizing is CPU work, not waiting. Non-blocking only helps when requests wait on I/O. CPU work needs more cores, separate workers or less work.
got: You can sort any slow endpoint into "waiting" or "computing" and name the right fix for each.
ref: What the event loop is (Node docs) | https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick
ref: Don't block the event loop | https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop
seq: A Request_A user; B Request_B user; L Event_loop refresh-cw; D Database database
A>L GET /history :: One loop thread receives request A.
L>D start query A :: It starts the query and does not wait. It just remembers what to do when the answer comes.
B>L GET /balance :: Request B arrives. The loop is free, so it handles B at once.
L>D start query B :: Two queries are now in flight on one thread.
D>L rows for B :: B's query was quick and finishes first.
L>B 200 OK :: B never waited for A. Compare this with one blocking worker.
D>L rows for A :: A's slow query finishes later.
L>A 200 OK :: One thread, two waits, no blocking.
L#! 3 s of computing :: Danger: heavy computing here would freeze the loop, and everyone on it.

== race | 2 | Race conditions
what: A **race condition** is a bug where the result depends on who gets there first. The usual shape is **read, decide, write**. Two requests read the same value, both decide it's fine, and both write.
The fix is to make the three steps one unbreakable step (**atomic**), or to let only one request in at a time (a **lock**).
On a backend you run many copies of your server, so a lock inside one copy protects nothing. The guard belongs where the data lives: usually the database.
know: Double-tapping a button before it disables is a race. On mobile you guard one screen. On a backend the two taps can land on two different machines.
ai: Its favourite bug. It writes "check the balance, then subtract" as two separate queries. The code reads perfectly, passes every test, and loses money under load.
do: Build the unsafe withdrawal, then fire 50 parallel requests at a balance of 100. Count how many succeed. Fix it three ways: one atomic update, a row lock, and a version number. Compare them.
q: Why doesn't an in-memory lock (`synchronized`, a mutex) fix this on a real backend?
a: The lock lives in one process. With two copies of the server, each has its own lock, and both can enter at once. The guard must sit in something they share, such as the database row.
got: You can point at any "check, then act" in a code review and say what happens when two of them overlap.
ref: PostgreSQL: explicit locking | https://www.postgresql.org/docs/current/explicit-locking.html
ref: Race conditions as an attack (PortSwigger) | https://portswigger.net/web-security/race-conditions
sim: race
spot: This withdrawal passed all its tests. Tap the line where the bug begins.
function withdraw(accountId, amount):
  balance = db.query("SELECT balance WHERE id = ?", accountId)
!  if balance >= amount:
    newBalance = balance - amount
    db.run("UPDATE SET balance = ? WHERE id = ?", newBalance, accountId)
    return "ok"
  return "insufficient funds"
=> The check uses a value that may already be old. Between the read and the write, another request can spend the same money. Safer: `UPDATE ... SET balance = balance - ? WHERE id = ? AND balance >= ?`, then look at how many rows changed.

== dstruct | 0 | Data structures inside real systems
what: You rarely write a tree at work, but you choose systems built from them, and their shape explains their behaviour.
- **Hash table:** jump straight to a key. No order, so no ranges. Caches live here.
- **B-tree:** sorted and shallow. Good for one key and for ranges. Most database indexes.
- **Append-only log:** only add to the end. Very fast writes. Kafka and database journals.
- **Heap:** always hands you the smallest item. Schedulers and job queues.
- **Bloom filter:** a tiny structure that says "definitely not here" or "maybe here".
know: A `Map` in your app is a hash table. A sorted list on screen that supports "load the next 20" behaves like a B-tree range scan.
ai: It keeps adding to an in-memory list or map with no limit. It works in the demo and slowly eats the server's memory in production.
do: Store a million keys in a hash map and in a sorted array. Time one lookup, then time "give me every key between X and Y". Explain the difference to someone.
q: Why can't a hash index answer "orders from the last 7 days" well?
a: Hashing scatters neighbours. Dates next to each other land in unrelated places, so a range means checking everything. A sorted structure keeps neighbours together.
got: Given a workload, you can name the structure that fits before you name a product.
ref: Big-O cheat sheet | https://www.bigocheatsheet.com/
ref: Bloom filters by example (interactive) | https://llimllib.github.io/bloomfilter-tutorial/
bars: Steps to find one key among 1,000,000 | steps | log
Hash table | 1 | jump straight to it
B-tree (pages read) | 3 | a few wide levels
Binary search | 20 | halve it each time
Scan everything | 1000000 | look at every row

== linux | 0 | The Linux you need on a server
what: Nearly every backend runs on Linux. You need a small set of ideas, not a thousand commands.
- **Processes** have an id, an owner and an exit code.
- **Permissions** say who may read, write or run a file.
- **File descriptors** are handles for open files and sockets, and they can run out.
- **Signals** ask a process to stop (`SIGTERM`) or kill it (`SIGKILL`).
- **Ports** are numbered doors that a process listens on.
know: Android is Linux underneath. `adb shell` gives you a Linux prompt, and each app runs as its own Linux user. That is how the app sandbox works.
ai: It suggests `chmod 777` or running as root to make an error go away. The error does go away, along with your protection.
do: On a Linux machine or container, start a server and answer five questions using only the terminal: which process owns the port, how much memory it uses, which files it has open, what it last logged, and what happens when you send it `SIGTERM`.
q: During a deploy, some users get broken responses. The platform sends `SIGTERM`, then `SIGKILL` a little later. What is the app probably not doing?
a: Shutting down gracefully. On `SIGTERM` it should stop taking new requests, finish the ones in progress, then exit. If it ignores the signal, it's killed mid-request.
got: You can log in to a strange server and work out what it runs and why it's unhappy.
ref: OverTheWire Bandit: learn Linux as a hacking game | https://overthewire.org/wargames/bandit/
ref: The Linux command line (free book) | https://linuxcommand.org/tlcl.php
seq: P Platform server-cog; A App server; U User smartphone
U>A POST /transfer :: A request is in progress.
P>A SIGTERM :: A deploy starts. The platform politely asks the app to stop.
A# stop accepting :: A well-behaved app refuses new requests but keeps working on this one.
A>U 200 OK :: The user gets a proper answer.
A# exit 0 :: Now it exits cleanly.
P!A SIGKILL :: If the app had ignored SIGTERM, this would cut it off mid-transfer. There's no way to catch this one.
