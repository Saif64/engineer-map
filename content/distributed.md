== partial | 3 | Partial failure
what: On one machine, a call works or fails. Between two machines there's a third result: **you don't know**. No answer can mean the request was lost, the other side crashed, it's just slow, or it did the work and the reply got lost.
From where you stand, these look exactly the same. That single fact creates timeouts, retries, idempotency, health checks and consensus.
So the question to ask of every arrow in a diagram is: what happens here when it's slow, when it fails, and when it works but we never hear about it?
know: Mobile developers know this better than most backend developers. You've always lived with a network that vanishes mid-request.
ai: It writes the happy path and wraps it in `catch (e) { log(e) }`. The code compiles, and the "did it happen?" question is quietly dropped.
do: Put a proxy such as Toxiproxy between two services you run. Add delay, cut connections and drop answers. Write down what the user sees each time.
q: You call a service and get no answer within 5 seconds. List what may be true.
a: It never got the request. It got it and crashed before, during or after the work. It's still working and will finish in a minute. It finished and the reply was lost. Your next step has to be safe in every one of these.
got: You look at an arrow in a diagram and automatically ask the three questions.
ref: Notes on distributed systems for young bloods | https://www.somethingsimilar.com/2013/01/14/notes-on-distributed-systems-for-young-bloods/
ref: Challenges with distributed systems (Amazon) | https://aws.amazon.com/builders-library/challenges-with-distributed-systems/
seq: A Service_A server; B Service_B server; D B's_database database
A~B request :: Case 1: the request is lost. Nothing happened.
A# no answer :: A sees silence.
A>B request :: Case 2: the request arrives.
B#! crashes :: B dies before doing the work. Nothing happened.
A# no answer :: A sees silence.
A>B request :: Case 3: the request arrives.
B>D saves it :: The work is done.
B~A OK :: The reply is lost.
A# no answer :: Same silence, but this time it happened. A can't tell the three apart.

== retry | 3 | Timeouts, retries and jitter
what: Every remote call needs a **timeout**. Without one, a slow partner slowly takes all your threads with it.
**Retries** hide small glitches, and they can also finish off a service that's struggling: if everyone tries three times, it gets three times the load at its worst moment.
So retry carefully. Only errors that may pass, only [[idem|idempotent]] work, only a few times. Wait longer each time (**exponential backoff**) and add randomness (**jitter**), so clients don't all come back in the same instant.
know: Picture a million phones losing the server at once and all retrying after exactly 5 seconds. Your app can attack your own backend by accident.
ai: It adds "retry 3 times" at every layer. With three layers that's 3 × 3 × 3 = 27 attempts for one tap. Retry at one layer only.
do: Simulate 1,000 clients that all fail at second 0. Plot arrivals per second with a fixed delay, with backoff, and with backoff plus jitter. Use the playground above to predict the shapes first.
q: How do you pick the timeout for a call that usually takes 50 ms?
a: From its real distribution, not by feel. Take a high percentile, such as the 99.9th, and add some room. Then check it against the caller: a timeout longer than the user is willing to wait only protects a corpse.
got: You can find where a system multiplies its own traffic when something fails.
ref: Timeouts, retries and backoff with jitter (Amazon) | https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/
ref: Retries, visually | https://encore.dev/blog/retries
sim: retry

== breaker | 0 | Circuit breakers and bulkheads
what: When a dependency is down, calling it again and again wastes your threads and slows its recovery. A **circuit breaker** watches the failures. After too many it **opens** and fails at once, without calling. After a pause it goes **half-open** and lets one test call through. If that works, it closes.
A **bulkhead** limits the damage in another way: give each dependency its own small pool, so one slow partner can't sink the whole ship.
Then decide the **fallback**: a cached value, a simpler page or an honest error.
know: An app that shows yesterday's data with a small "offline" note, instead of an endless spinner, is doing exactly this.
ai: It adds a breaker library with default settings and no fallback. Now the failure is faster, and the user still gets nothing.
do: Give a service a dependency you can switch off. First without a breaker: watch unrelated endpoints die too. Then with one: measure how fast you fail and how you recover.
q: The recommendations service is down. Should the product page be down as well?
a: No. Show the page without recommendations. Decide in advance which parts are essential and which are extras, and give every extra a fallback.
got: You can split any page into "must work" and "nice to have", and prove the page survives losing the second group.
ref: Circuit breaker (Martin Fowler) | https://martinfowler.com/bliki/CircuitBreaker.html
ref: Addressing cascading failures (Google SRE) | https://sre.google/sre-book/addressing-cascading-failures/
sim: breaker

== queueing | 3 | Queueing and overload
what: Why is a server fine at 70% busy and terrible at 95%? Because work arrives in bursts, and at 95% there's no spare moment to catch up. In a simple model, time in the system is the work time divided by the idle share: at 50% busy it doubles, at 90% it's ten times, at 95% twenty times.
**Little's law** links the rest: requests in progress = arrival rate × time each one takes.
When work comes faster than you can do it, no queue is long enough. You must **shed load** or push back on the sender (**backpressure**).
know: A list that receives updates faster than it can draw them must drop or merge some. Buffering all of them only moves the crash.
ai: It gives a queue no maximum size. Under overload it grows until memory ends, and by then every item in it is too old to matter.
do: Load-test any endpoint and raise the traffic in steps. Plot latency against throughput. Find the knee in the curve and explain what ran out there.
q: Your service gets 200 requests per second and each takes 0.25 seconds. How many are in progress at a time? What happens if each one slows down to 1 second?
a: 200 × 0.25 = 50. At 1 second it's 200. If you only have 100 threads, half the requests are now stuck waiting, though the traffic didn't change at all.
got: You leave headroom on purpose and can defend its cost to a manager.
ref: Queueing, visually | https://encore.dev/blog/queueing
ref: Using load shedding to avoid overload (Amazon) | https://aws.amazon.com/builders-library/using-load-shedding-to-avoid-overload/
sim: queue

== cache | 3 | Caching
what: A **cache** keeps a copy of an answer somewhere closer or faster. If most reads ask for the same few things, a small cache takes most of the load.
The hard part is that a copy can be **stale**. You choose how: expire after some time (**TTL**), or delete the copy when the truth changes. Usually do both, so a missed delete heals by itself.
Watch for the **stampede**: a popular key expires, and a thousand requests go to the database in the same second.
know: Image caching, HTTP caching, "show the old list while refreshing". You've done all of it. The new part is that this copy is shared, so one stale or leaked value reaches everyone.
ai: It caches first and asks later. A common disaster is caching a personal response under a key without the user's id. Now people see each other's data.
do: Put a cache in front of a slow query. Measure the hit rate. Then change the data and count how long the old value lives on. Then let a hot key expire under load and watch the database.
q: A 99% hit rate drops to 98%. Is that worth waking someone up for?
a: It might be. Misses went from 1% to 2%, so the database now gets **twice** the traffic from this cache. Watch the misses, not the hits.
got: For any cached value you can say how stale it may be, who removes it, and what happens if the cache is empty.
ref: Caching challenges and strategies (Amazon) | https://aws.amazon.com/builders-library/caching-challenges-and-strategies/
ref: HTTP caching on MDN | https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching
sim: cache

== repl | 3 | Replication and lag
what: **Replication** keeps copies of the data on several machines. The common form has one **leader** that takes all writes and **followers** that copy it. You gain safety if a machine dies, and followers can serve reads.
If followers copy a moment later (**asynchronous**), reading from one can show the past. That delay is the **replication lag**. If the leader waits for a follower (**synchronous**), you lose nothing, but every write is slower and depends on that follower.
Common cure: after a user writes, send that user's reads to the leader for a while (**read your own writes**).
know: You post a comment, the list reloads, and it isn't there. A second later it is. You've probably fixed that in the app with an optimistic update, without knowing this was the cause.
ai: It says "add a read replica" for speed and doesn't mention that a check such as "is this name taken?" may now be answered from the past.
do: Run a leader and one follower. Write to the leader and read from the follower at once in a loop, under load. Count the stale reads. Then add read-your-own-writes and count again.
q: The leader dies while a follower is 2 seconds behind. You promote that follower. What have you lost?
a: Up to 2 seconds of writes that users were told had succeeded. If that isn't acceptable, as with payments, at least one follower must confirm before you say yes.
got: You can say for each read in a system whether it may see the past.
ref: PostgreSQL: replication | https://www.postgresql.org/docs/current/warm-standby.html
ref: Eventually consistent (Werner Vogels) | https://www.allthingsdistributed.com/2008/12/eventually_consistent.html
sim: repl

== shard | 6 | Sharding
what: When one machine can't hold the data or take the writes, you split it. Each **shard** owns some of the rows, chosen by a **shard key**.
A good key spreads the load evenly and keeps together what's read together. Sharding by customer means one customer's data lives in one place. Questions across all customers now ask every shard.
Simple `hash(key) % N` breaks when N changes, because nearly every key moves. **Consistent hashing** places shards on a ring, so adding one moves only its fair share.
know: Imagine splitting one local database into files per account. Opening one account is easy. "Search everything" now opens every file.
ai: It suggests sharding far too early. One good machine with replicas and indexes goes a very long way, and sharding is painful to undo.
do: Take 100,000 random keys and place them with `% 4`, then `% 5`. Count how many moved. Do the same on a hash ring. The playground above shows it live.
q: You shard a social app by user id. One celebrity has 50 million followers. What breaks?
a: One shard gets far more traffic than the rest: a **hot spot**. More shards don't help, since all that load is on one key. You treat that key specially: cache it, copy it or split it.
got: You can propose a shard key and name the query it makes painful.
ref: Consistent hashing (Hello Interview) | https://www.hellointerview.com/learn/system-design/core-concepts/consistent-hashing
ref: Dynamo: Amazon's key-value store (paper) | https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf
sim: ring

== cap | 6 | CAP and consistency
what: When the network between two copies breaks, you have to choose. Refuse some requests and stay correct (**consistency**), or answer everyone and risk being out of date (**availability**). That's **CAP**. It isn't "pick two of three", because network breaks aren't optional.
Most days the network is fine, and the real trade is **latency against consistency**: do you wait for the other copies to agree? (**PACELC** adds this half.)
Decide per feature, not per company. A like counter can be wrong for a minute. A bank balance used to approve a payment can't.
know: Offline mode is choosing availability. You let the user keep working on old data and promise to sort it out later. Now you know what that promise costs.
ai: It labels whole databases "CP" or "AP". Real databases have settings, and the same one can behave either way per query.
do: List ten features of an app you know. For each, decide what it should do when the data may be stale: block, show it with a warning, or not care. Defend the two hardest ones.
q: Two shops in different cities sell the last item while the link between them is down. What are your options?
a: Refuse the sale until the link is back: correct, but you lose sales. Or sell in both and apologise to one customer later: available, with a business process to clean up. It's a business choice, and your job is to make it visible.
got: You can explain CAP without the triangle, using a real feature and its cost.
ref: Please stop calling databases CP or AP (Martin Kleppmann) | https://martin.kleppmann.com/2015/05/11/please-stop-calling-databases-cp-or-ap.html
ref: Jepsen: consistency models | https://jepsen.io/consistency
decide: The link between two copies is down. What should this feature do?
@1 What happens if it acts on old data?
Someone loses money or safety -> 2
Someone is confused for a moment -> =**Stay available.** Show what you have, mark it as possibly old, and fix it when the link returns.
Nobody notices -> =**Stay available** and don't spend another minute on it.
@2 Can the business undo it afterwards?
Yes, with a refund or an apology -> =**Stay available with a limit.** Allow small amounts, record everything and settle later. Offline card payments work this way.
No -> =**Stay consistent.** Refuse clearly and honestly until the copies can agree.

== log | 3 | Queues and event logs
what: A **queue** lets you accept work now and do it later. The sender doesn't wait, bursts get smoothed out, and a crashed worker's job goes to another one.
An **event log** such as Kafka keeps the messages. Many readers can each follow at their own pace, and re-read the past.
Delivery is usually **at least once**: a worker can finish the job and crash before saying so, and then the message comes again. So make each handler [[idem|idempotent]]. "Exactly once" normally means "at least once, and we notice repeats".
know: A background worker that uploads photos when Wi-Fi returns is a queue with retries. You already know jobs can run twice.
ai: It treats a queue as a function call that can't fail. It leaves out the repeat, the order, and the **poison message** that fails forever and blocks everything behind it.
do: Send 1,000 jobs to a queue and kill the worker at random moments. Prove that each job took effect exactly once. Then add one job that always crashes and keep the rest moving.
q: Kafka keeps messages in order. Always?
a: Only within one **partition**. Messages that must stay in order, such as events of one account, need the same key so they land in the same partition. Across partitions there's no order.
got: You can answer three questions about any queue: what if it comes twice, what if it comes out of order, and what if it never succeeds?
ref: Using logs to build a solid data infrastructure (Martin Kleppmann) | https://martin.kleppmann.com/2015/05/27/logs-for-data-infrastructure.html
ref: Apache Kafka: introduction | https://kafka.apache.org/intro
seq: A API server; Q Queue list-ordered; W Worker cpu; D Database database
A>Q job #7: send receipt :: The API writes the job down and answers the user at once.
Q>W job #7 :: A worker picks it up. The queue hides it from the others for now.
W>D done #7 :: The work succeeds, and the worker records that #7 is done.
W#! crash :: It dies before telling the queue.
Q>W job #7 again :: The queue heard nothing, so it delivers the job again. This is at-least-once.
W>D is #7 done? :: The new worker checks first.
D>W yes :: Already done. Skip it.
W>Q finished #7 :: Now the queue can forget it. Delivered twice, done once.

== outbox | 3 | Outbox and sagas
what: You save an order in your database and publish an "order placed" event. Two systems, no shared transaction. Crash in between, and one of them is wrong forever. This is the **dual write** problem.
The **outbox** solves it. In one transaction, save the order **and** a row in an `outbox` table. A separate process reads that table and publishes, trying again until it works.
A **saga** handles longer work across services: a chain of local steps, each with an **undo** step. If step 3 fails, you run the undos for 2 and 1.
know: An offline-first app saves the change locally together with a "to sync" record, and a worker sends it later. That's an outbox. You may have built one already.
ai: It writes `save(order)` and then `publish(event)` on the next line. It looks obviously right, and it's one of the most common hidden bugs in distributed systems.
do: Write the two-line version and kill the process between the lines. See the lost event. Then build the outbox, kill it anywhere you like, and show that the event always gets out.
q: Can the outbox publish the same event twice?
a: Yes, if it crashes after publishing and before marking the row as sent. So consumers must cope with repeats. Each pattern moves the problem to a place where it's easier to solve.
got: You spot dual writes in reviews, and can explain the failure in two sentences.
ref: Transactional outbox pattern | https://microservices.io/patterns/data/transactional-outbox.html
ref: Saga pattern | https://microservices.io/patterns/data/saga.html
seq: S Order_service server; D Its_database database; R Relay refresh-cw; Q Event_log list-ordered
S>D save order :: The naive way. First the order.
S#! crash :: Then the process dies before publishing. The order exists and nobody else will ever know.
S>D order + outbox row :: With an outbox, both go into one transaction. Both exist, or neither does.
R>D anything unsent? :: A separate relay keeps looking.
D>R "order placed" :: It finds the row, even if the service crashed long ago.
R~Q publish :: Publishing fails? The row is still there.
R>Q publish :: So it tries again until it works.
R>D mark as sent :: Done. If it crashes right here, the event goes out twice, so consumers must handle repeats.

== limit | 3 | Rate limiting
what: A **rate limit** says how much one caller may ask. It protects you from abuse, from bugs and from one customer eating everyone's share.
The classic method is the **token bucket**. Each caller has a bucket that fills at a steady rate up to a maximum. A request takes one token. No token, no service: answer `429` and say when to try again. Bursts are fine until the bucket is empty.
Choose carefully **what you count by**: account, API key, IP address, or a mix.
know: You've seen 429 from someone else's API. Respect `Retry-After` in the app, and you become the polite client you'd want as a server owner.
ai: It keeps the counter in the server's memory. With ten copies, the real limit is ten times higher, and each deploy sets it back to zero.
do: Build a token bucket, then share it between three server copies using Redis or a database. Attack it with parallel requests. Is the limit still exact? Does it need to be?
q: You limit login attempts to 5 per minute per IP address. How does an attacker get around it, and who do you hurt?
a: They use thousands of addresses, one try each. And you may block a whole office or mobile network that shares one address. Count by account as well, and slow things down rather than only blocking.
got: You can design limits for a login page, a public API and an expensive search, and explain why they differ.
ref: Rate limiting, visually | https://smudge.ai/blog/ratelimit-algorithms
ref: Scaling your API with rate limiters (Stripe) | https://stripe.com/blog/rate-limiters
sim: bucket

== quorum | 0 | Quorums
what: Keep N copies of the data. Call a write done when W copies confirm it. Read from R copies and take the newest. If **R + W > N**, the two groups must share at least one copy, so a read meets the latest finished write.
With N = 3, W = 2 and R = 2, any one machine can be down and both still work. With W = 3 writes are safest, but one dead machine stops all of them.
Real systems have more edge cases than the formula, such as writes that overlap or half succeed.
know: Think of telling a secret to 2 of 3 friends. Later you ask any 2 of them. At least one of those knows.
ai: It quotes the formula as a guarantee of perfect consistency. It's a strong hint, and the details of a real system can still break it.
do: Use the playground to find every setting for N = 5 that survives two dead machines for both reads and writes. Then explain why N = 4 is hardly better than N = 3.
q: N = 3, W = 1, R = 1. What do you get, and when is that a good idea?
a: The fastest reads and writes, and old values are possible, because the groups may not overlap. It's fine for view counts or sensor data, where one stale number costs nothing.
got: You can choose N, W and R for a feature and say what happens when one and then two machines die.
ref: Dynamo (paper, section 4.5) | https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf
ref: Jepsen: consistency models | https://jepsen.io/consistency
sim: quorum

== raft | 0 | Consensus and leader election
what: Many systems need one answer to "who's in charge?" Two leaders at once (**split brain**) can destroy data.
**Raft** is an agreement method made to be understandable. Nodes vote. A candidate with votes from a **majority** becomes leader. The leader copies each change to the others, and it counts once a majority has it.
Two majorities always share a member, so there can't be two in one term. Five nodes survive two failures. An even number adds cost and no extra safety.
know: You haven't needed this on a phone, which has one copy of everything. The nearest thing is deciding which of your devices holds the true version of a document.
ai: It'll gladly write you a leader election using a lock with a timeout. That fails when the old leader pauses for ten seconds, wakes up and still believes it's in charge.
do: Play with the Raft visualisation in the links. Cut off the leader and predict what each side does before you press play. Don't build your own for real work: use etcd, ZooKeeper or your database.
q: A 5-node cluster splits into groups of 3 and 2. The old leader is in the group of 2. What happens?
a: The 3 elect a new leader and carry on. The old leader can't reach a majority, so nothing it accepts becomes final. When the network heals, it sees the newer term and steps down.
got: You can explain why majorities prevent split brain, with a drawing and no formulas.
ref: Raft, step by step (interactive) | https://thesecretlivesofdata.com/raft/
ref: The Raft site: paper and visualisation | https://raft.github.io/
seq: A Node_A server; B Node_B server; C Node_C server
A# leader, term 1 :: Everything is calm. A sends regular heartbeats.
A~B heartbeat :: A gets cut off from the others.
B# no heartbeat… :: B waits a random time, so not everyone stands up at once.
B>C vote for me, term 2 :: B becomes a candidate for the next term.
C>B yes :: That's 2 of 3, a majority. B is the leader of term 2.
A#! still thinks it leads :: A can't get a majority, so nothing it accepts becomes final.
B>A heartbeat, term 2 :: The network heals. A sees a higher term.
A# steps down :: A becomes a follower and copies B's log. Never two real leaders.

== clocks | 0 | Clocks and ordering
what: Every machine's clock is a little wrong, and clocks get corrected, sometimes **backwards**. So two timestamps from two machines can't prove which event came first.
Use **wall-clock** time for people ("sent at 14:03"). Use a **monotonic** clock, which never goes backwards, to measure durations and timeouts. To order events, use something that counts: a version number, a database sequence or a **logical clock**.
"Last write wins" by timestamp means "the machine with the fastest clock wins".
know: Users change the phone's time to cheat in games or skip waiting. You already know never to trust the device clock. Servers are only more polite about it.
ai: It sorts events from several servers by `created_at` and treats that as the truth. It works until two clocks differ by 200 ms and a reply appears before its question.
do: Give two simulated servers clocks that differ by a second. Let both edit one record with "last write wins". Lose an edit, then fix it with version numbers.
q: Your code measures a request with `end - start` from the wall clock and sometimes logs a negative time. Why?
a: The clock was corrected between the two readings. Use the monotonic clock for durations. It has no meaning as a date, but it never goes backwards.
got: You notice each time a design relies on two machines agreeing on the time.
ref: The trouble with timestamps (Kyle Kingsbury) | https://aphyr.com/posts/299-the-trouble-with-timestamps
ref: Lamport: time, clocks and the ordering of events (paper) | https://lamport.azurewebsites.net/pubs/time-clocks.pdf
seq: A Server_A,_clock_right clock; D Shared_record database; B Server_B,_1_s_slow clock
A>D title = "Draft" at 10:00:05 :: A saves first. Its clock is right.
B>D title = "Final" at 10:00:04.5 :: Half a second later B saves the newer text, but its clock runs one second slow.
D#! keeps "Draft" :: Last write wins by timestamp, so the newer edit is thrown away without any error.
B>D "Final", based on version 1 :: With version numbers, B says which version it edited.
D# version 2 = "Final" :: Versions count what happened. Nobody's clock matters.
