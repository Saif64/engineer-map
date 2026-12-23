== container | 0 | What containers really are
what: A container isn't a small computer. It's an ordinary Linux **process** wearing blinkers. **Namespaces** limit what it can see: its own files, network and process list. **Cgroups** limit what it can use: memory and CPU.
An **image** is a stack of read-only file layers plus a start command. All containers on a host share its kernel, which makes them light and also means the wall is thinner than a virtual machine's.
What you gain is **sameness**: the thing you tested is the thing that runs.
know: An Android app also runs in a sandbox, as its own user on a shared kernel. The idea is familiar, and the packaging is new.
ai: Its Dockerfiles run as root, use a huge base image, copy the whole folder in (secrets too) and rebuild everything on each change. Four things to check every time.
do: Start a container and find its process from the host. Then give it a 100 MB memory limit, use more and explain what killed it. Finally, get an image of yours to half its size.
q: Your container writes uploaded files to its own disk. What happens on the next deploy?
a: They're gone. A container's own disk is thrown away with it. Anything that must last belongs in a volume, object storage or a database.
got: You can explain a container without the words "lightweight virtual machine".
ref: Docker: what is a container? | https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/
ref: Containers from scratch (Liz Rice, talk) | https://www.youtube.com/watch?v=8fi7uSYlOdc
arch: H One_Linux_kernel cpu 1,2; A Container_A box 0,0; B Container_B box 1,0; V Virtual_machine monitor 2,0; K Its_own_kernel cpu 2,1
A>H plain system calls :: Container A is a normal process. It asks the host's kernel for everything.
B>H the same kernel :: So does B. They can't see each other, but they share the floor.
A# sees only its own files :: Namespaces: a private view of files, network and processes.
B#! over its memory limit :: Cgroups: use too much and the kernel stops it.
V>K its own whole system :: A virtual machine brings its own kernel. Heavier, with a thicker wall.
K>H through a hypervisor :: That's the real difference: where the wall is.

== deliver | 5 | Shipping safely
what: **Continuous integration** checks each change automatically: build, tests, analysis. **Continuous delivery** makes each good change ready to ship. Small changes, often, are **safer** than big ones, because you know what broke.
Separate **deploying** (the code is there) from **releasing** (users get it). A **feature flag** turns it on. A **canary** gives it to 1% first and compares.
The most important button is the one that takes it back. Practise it.
know: Staged rollout in the app stores is a canary. But a store can't pull an app back from phones. On a server you can go back in seconds, if you've prepared for it.
ai: It speeds up writing code, so checking becomes the bottleneck. More changes with the same careful rollout is good. More changes with less care is how outages happen.
do: Build a pipeline for your service: tests, build, deploy to one of two copies, compare error rates, continue or go back by itself. Then ship a bug on purpose and see how many users it reaches.
q: The new version has a bug, and it already changed the database schema. Can you roll back?
a: Only if the old code still works with the new schema. This is why schema changes go out separately and in [[migrate|compatible steps]]. A rollback has to be designed beforehand.
got: You can deploy on a Friday afternoon and be calm about it, for good reasons.
ref: Canarying releases (Google SRE workbook) | https://sre.google/workbook/canarying-releases/
ref: Feature toggles (Martin Fowler's site) | https://martinfowler.com/articles/feature-toggles.html
sim: canary

== observe | 5 | Logs, metrics and traces
what: You can't attach a debugger to a million users. A system must explain itself from the outside. That's **observability**.
- **Metrics:** numbers over time. Cheap. They tell you **that** something is wrong.
- **Traces:** one request's path through all services, with timing. They tell you **where**.
- **Logs:** what happened in detail. They tell you **why**.
Tie them together with one **request id** that travels through every service. For each service watch four signals: latency, traffic, errors and saturation.
know: You've got crash reports and analytics on the app side. Send a request id from the app, and you can follow one user's tap all the way to the database.
ai: It writes `log("error happened")`. Which user, which order, which attempt? And it logs in a loop, which costs money and hides the one line you need.
do: Add a request id, structured logs and four metrics to your service. Then have a friend break something secretly. Find it using only the dashboards.
q: Average latency is a steady 80 ms, and support gets complaints about slowness. How can both be true?
a: The average hides the tail. If 2% of requests take 4 seconds, most people are fine and some suffer a lot. Look at the 95th and 99th [[pctl|percentile]], and split by region, version and customer.
got: You can answer "why was it slow for this one user at 14:03?" without adding new code.
ref: Monitoring distributed systems (Google SRE) | https://sre.google/sre-book/monitoring-distributed-systems/
ref: OpenTelemetry: observability primer | https://opentelemetry.io/docs/concepts/observability-primer/
bars: One slow request as a trace: which box would you open? | ms | linear
Whole request | 1240 | everything the user waited for
Check login | 15 | fine
Load the cart | 40 | fine
Price service | 1130 | here is the time
Waiting for a connection | 1090 | inside the price service
The query itself | 25 | the database is innocent
Render the answer | 30 | fine

== pctl | 5 | Percentiles and the slow tail
what: Sort all response times. The **p50** is the middle one. The **p99** is the one that 99% are faster than. Averages mix the good and the terrible into a number nobody ever experienced.
The tail matters more than it seems. If a page makes 100 calls and each has a 1% chance of being slow, then **63%** of pages contain at least one slow call.
Never average percentiles from several machines: the result means nothing. Combine the raw measurements or histograms.
know: Your app runs smoothly at 60 frames per second on average, and users complain about stutter. They feel the worst frames, not the average ones. Same thing.
ai: It writes load tests that report an average, run for 10 seconds and use one user. All three hide the problem you're looking for.
do: Measure one endpoint 10,000 times under load. Report p50, p95, p99 and the maximum. Draw the histogram and explain the second bump, if there is one.
q: One call in 100 takes a second, the rest take 10 ms. A page makes 30 such calls in parallel. How many pages are slow?
a: 1 − 0.99³⁰ ≈ 26%. A "1% problem" has become a problem for one page in four. Do fewer calls, or cut the tail.
got: You react to "the average is fine" with exactly one question: and the p99?
ref: The tail at scale (Google, CACM) | https://research.google/pubs/the-tail-at-scale/
ref: How not to measure latency (Gil Tene, talk) | https://www.youtube.com/watch?v=lJ8ydIuPFeU
sim: pctl

== slo | 5 | SLOs and error budgets
what: "It should always work" isn't a goal. It's a wish. Pick a measure that users feel, the **SLI**, such as "share of payments that succeed within 2 seconds". Set a target, the **SLO**, such as 99.9% over 30 days.
The rest is your **error budget**: 0.1% may fail. Budget left? Ship faster. Budget gone? Stop features and fix reliability. It turns an argument between people into a number.
Each extra nine costs far more than the one before it, and users behind a mobile network may never notice.
know: A crash-free rate of 99.8% as a gate for releases is an SLO. You've been using one.
ai: It proposes 99.99% because it sounds professional. That's about four minutes a month, less than it takes a person to wake up and log in.
do: Write one SLI and one SLO for your service, from the user's view. Work out the budget. Then decide in advance what happens when it's used up.
q: Your service depends on three others, each 99.9% available. What's the best you can promise if you need all three on every request?
a: About 99.7%, since the failures add up (0.999³). To promise more you need a fallback, a cache or fewer hard dependencies.
got: You can negotiate a reliability target with a product manager and explain its price.
ref: Service level objectives (Google SRE) | https://sre.google/sre-book/service-level-objectives/
ref: Implementing SLOs (Google SRE workbook) | https://sre.google/workbook/implementing-slos/
sim: slo

== incident | 5 | Incidents and post-mortems
what: Things will break. What counts is how fast you notice, how calmly you work and whether you learn.
First **stop the bleeding**: roll back, turn off the flag, shift traffic. Finding the cause can wait until users are fine. One person **leads** and doesn't fix. Others fix. Someone writes down times and tells the outside world.
Afterwards, write a **blameless post-mortem**: what happened, why it made sense at the time, what will change. "Someone made a mistake" is never the end. Ask why the system allowed it.
know: A bad release, a crash spike, an urgent hotfix: you know the feeling. A server gives you a faster way out. Use it first.
ai: Good at summarising logs and suggesting suspects. Never let it run a fix on production alone at 3 a.m. Someone has to own that decision.
do: Have a friend break your service without telling you how. Run it as a real incident with a timer, a lead and notes. Then write the post-mortem and do its first action.
q: Errors jump two minutes after a deploy, but the change "can't possibly cause this". What do you do?
a: Roll back. It's cheap, quick and tells you something either way. Arguing about whether it's possible costs users' time. Investigate once things are quiet.
got: You're the one who gets calmer when the alarm goes off, because you have a method.
ref: Managing incidents (Google SRE) | https://sre.google/sre-book/managing-incidents/
ref: Post-mortem culture (Google SRE) | https://sre.google/sre-book/postmortem-culture/
decide: Error rate jumped to 20%. You're on call. What now?
@1 Did something change in the last hour?
Yes, a deploy or a flag -> =**Take it back now.** Investigate after the graph recovers.
No, or I don't know -> 2
@2 Is it everyone, or some?
Some: one region, version or customer -> =**Isolate that part.** Shift traffic away or switch that feature off, then compare it with the healthy ones.
Everyone -> 3
@3 Is a dependency failing?
Yes -> =**Use the fallback,** open the breaker, contact them. Tell users honestly what doesn't work.
No, ours is overloaded -> =**Shed load:** limit the heaviest callers, switch off extras, add capacity. Then look for the reason.
No idea yet -> =**Get a second person** and split up: one looks, one leads and writes. Announce it now, not when you know more.

== debug | 5 | Debugging anything
what: Debugging is science with a deadline. **Observe** exactly what happens. Form **one** guess. Work out what you'd see if it were true. **Test** it. Keep what you learned, and repeat.
Cut the search area in half each time: does the request reach the server? Yes: then half the system is innocent. What changed? What's different between the case that works and the one that doesn't?
Change one thing at a time. And read the error message. All of it.
know: You've done this with a widget that won't lay out properly: remove half, see if it's still wrong. A distributed system is the same with slower feedback.
ai: It guesses quickly and changes five things. Sometimes it works, and then nobody knows why, and the cause is still there. Ask it for guesses to test, not for fixes to paste.
do: Keep a bug diary for a month: symptom, first guess, real cause, what would have found it faster. You'll see your own blind spots after about ten entries.
q: A bug appears only in production, about once in 10,000 requests. Where do you start?
a: Compare. What do the failing ones share: time, server, version, customer, size, being parallel to another? "Rare and only under load" smells like a [[race|race]], a timeout or a full pool. Add the measurement that would separate those, then wait for it to happen again.
got: You can explain how you know the cause, and not just that the problem went away.
ref: The USE method (Brendan Gregg) | https://www.brendangregg.com/usemethod.html
ref: Effective troubleshooting (Google SRE) | https://sre.google/sre-book/effective-troubleshooting/
decide: A user says "the app doesn't load". Cut it in half.
@1 Does the request show up in the server's logs?
No -> 2
Yes -> 3
@2 Does it work from another network?
Yes -> =**It's between them and you:** DNS, a proxy, a firewall or a certificate on that network.
No -> =**It's the front door or the app:** load balancer, certificate, a wrong address or a crash before the request.
@3 Did the server answer quickly?
Yes, with 200 -> =**It's after the server:** the size of the answer, parsing or drawing. Look at the app with that exact response.
Yes, with an error -> =**Read that error** for this request id. Then find the last request like it that worked, and compare.
No, slowly -> =**Open the trace.** Find the longest box, then ask: is it working, or waiting?

== k8s | 0 | Kubernetes in one picture
what: You tell Kubernetes the state you **want**: "three copies of this, always". It compares that with what's there, over and over, and fixes the difference. That loop is the whole idea.
A **pod** is one or more containers that live together. A **deployment** keeps the number of pods and swaps versions gradually. A **service** is a stable address in front of pods that come and go. An **ingress** or gateway is the door to the outside.
It's powerful and heavy. A small team is often better off with something simpler that somebody else runs.
know: You already think declaratively: `UI = f(state)`. Kubernetes is that for servers. You describe, and it makes it so.
ai: It writes a thousand lines of YAML for a hobby project. And it leaves out resource limits and health probes, the two things that decide whether the cluster stays alive.
do: Run a small local cluster (kind or minikube). Deploy your service with three copies. Delete a pod by hand and watch the loop. Then ship a broken version and see what the readiness probe saves you from.
q: What's the difference between a liveness and a readiness probe?
a: Failing **readiness** means "don't send me traffic now". Failing **liveness** means "restart me". If you mix them up, a slow start or a slow database becomes an endless restart loop.
got: You can say what Kubernetes gives you, and when you'd advise against it.
ref: Kubernetes: concepts | https://kubernetes.io/docs/concepts/overview/
ref: The illustrated children's guide to Kubernetes | https://www.cncf.io/phippy/the-childrens-illustrated-guide-to-kubernetes/
arch: Y You user 0,0; W Wanted_state file-text 1,0; L Control_loop refresh-cw 1,1; P Pod_1 box 0,2; Q Pod_2 box 1,2; R Pod_3 box 2,2; S Service network 2,0
Y>W "3 copies of v1" :: You write down what you want, not how to do it.
L>W what's wanted? :: The loop reads it again and again.
L>P start :: There are none yet, so it starts them.
L>Q start :: And another.
L>R start :: And a third. Wanted equals real.
S>Q traffic :: The service gives them one stable address.
Q#! crashes :: At 3 a.m. one of them dies.
L>Q start a new one :: 2 isn't 3, so the loop fixes it. Nobody had to wake up.

== cloud | 0 | Cloud building blocks and cost
what: Under the hundreds of product names there are only a few bricks: **compute** (run my code), **storage** (keep my files), **database**, **network**, **queue** and **identity** (who may do what).
**Managed** services cost more per hour and save you nights. Rent what isn't special about your product.
Describe your infrastructure **as code**, so it can be reviewed, repeated and rebuilt. And read the bill: data leaving the cloud, forgotten machines and chatty logs surprise nearly everyone.
know: Firebase is a bundle of managed bricks with a friendly name. You've used most of this list already.
ai: It creates resources with wide-open rights because then it works the first time: a public bucket, a database open to the world, an admin role for a small job.
do: Put your service online with infrastructure as code, on a free tier, with a spending alert set first. Destroy it all and rebuild it with one command.
q: Serverless functions or a small server that's always on?
a: Functions for rare or bursty work: you pay nothing when it's quiet and accept slow first starts. A steady load is usually cheaper on a server. Do the sum with your real traffic.
got: You can translate any cloud product name into one of the bricks, and guess what makes it expensive.
ref: AWS Well-Architected framework | https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html
ref: OpenTofu: infrastructure as code | https://opentofu.org/docs/intro/
decide: Where should this run?
@1 How often does it have work?
A few times a day, or in bursts -> =**A function or a scheduled job.** Pay per run.
All the time -> 2
@2 Do you need control over the operating system?
Yes, special hardware or software -> =**A virtual machine.** You patch it, you own it.
No -> 3
@3 Do you already run many services with a platform team?
No -> =**A managed container service.** Hand over an image, get an address. The right answer surprisingly often.
Yes -> =**Kubernetes** may pay off, since the cost is shared by many teams.

== backup | 0 | Backups you can trust
what: You don't have a backup until you've **restored** it. Many teams find out on the worst day that the file was empty, or that the key to open it was on the lost server.
Follow **3-2-1**: three copies, on two kinds of storage, one of them somewhere else. Make one of them impossible to change, so an attacker can't delete it.
A replica isn't a backup. It copies your mistake within milliseconds. **Point-in-time recovery** lets you go back to the minute before it.
know: Cloud backup on a phone feels reliable until someone switches phones and the one important app isn't included. Test the restore, not the backup.
ai: It writes a script that makes a dump every night. It won't mention that nobody watches whether it still runs, or that nobody has ever loaded one.
do: Delete your service's database on purpose, in a test environment. Restore it from the backup with a timer. Write down the time and every surprise. Do it again next month.
q: Someone runs `DELETE FROM orders` without a `WHERE`. Do your three replicas help?
a: No. They're all empty within a second. You need yesterday's backup plus the log of changes up to one moment before the mistake.
got: You can say how much you'd lose, how long it would take, and when you last proved it.
ref: PostgreSQL: continuous archiving and point-in-time recovery | https://www.postgresql.org/docs/current/continuous-archiving.html
ref: GitLab's database outage of 2017 (post-mortem) | https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/
seq: Y You user; D Database database; R Replica copy; B Backup_+_change_log hard-drive
D>R every change :: The replica follows within milliseconds.
D>B full copy at night :: Once a day, everything.
D>B each change, all day :: And the list of changes since then.
Y!D DELETE FROM orders :: At 14:02 somebody forgets the WHERE.
D!R the same delete :: The replica does its job perfectly and is empty too.
Y>B back to 14:01:59 :: Take last night's copy and replay the changes until just before.
B>D restored :: You lose nothing but the time it took. If you've practised it.
