== tap | 1 | What happens when you tap
what: One tap becomes a relay race. The phone turns a name into an address (**DNS**), opens a connection (**TCP**), makes it private (**TLS**) and sends a request (**HTTP**). A **load balancer** picks a server. The server checks who you are, asks the **database**, and the answer travels back.
Every hop adds time, and every hop can fail on its own. Most of this map is about one of these hops.
know: You've lived on the left edge of this picture for years, behind an HTTP client. Backend engineering is owning the rest of it.
ai: It writes code for one hop at a time and assumes the others work. It rarely asks what the user sees when hop 5 is slow.
do: Run `curl -w` with timing output against a site you like (the curl docs list the variables). Write down the time for DNS, connect, TLS and first byte. Which part would a server closer to you improve?
q: The app shows a spinner for 8 seconds, but the server's log says the request took 40 ms. Name three places the time could be.
a: Before the server: DNS, connection setup, a weak radio signal, or waiting in the load balancer's queue. After it: a large response on a slow link, or the app parsing and drawing it. Server time is only one slice of what the user feels.
got: You can draw this path from memory and say what breaks if you remove any box.
ref: High Performance Browser Networking (free book) | https://hpbn.co/
ref: How DNS works, as a comic | https://howdns.works/
arch: P Phone smartphone 0,0; D DNS globe 1,0; L Load_balancer network 0,1; A API_server server 1,1; C Cache zap 0,2; B Database database 1,2
P>D where is api.shop.example? :: The phone knows a name. Networks need an address, so it asks DNS first.
D>P 203.0.113.10 :: Now it has an IP address. It will remember it for a while.
P>L TCP + TLS handshake :: It opens a connection and agrees on encryption keys. No useful data has moved yet.
P>L GET /orders :: Finally, the real request.
L>A forward :: The load balancer picks one healthy server out of many.
A>C have it already? :: The server tries the cache, because memory is much faster than a query.
C>A no :: A miss. It has to do the real work.
A>B SELECT ... :: The database finds the rows. This is often the slowest server-side step.
B>A rows :: The server turns rows into JSON.
A>P 200 OK + JSON :: The answer goes back through the load balancer. The app still has to parse and draw it.

== dns | 0 | DNS
what: **DNS** is the internet's phone book: it turns `api.shop.example` into an IP address. The question goes to a **resolver**, which asks the root, then the servers for the ending (`.example`), then the domain's own servers.
Every answer carries a **TTL**, the number of seconds others may remember it. A long TTL is fast and slow to change. A short TTL is the reverse.
know: "Unable to resolve host" in your app logs is this step failing. It usually means no internet or a bad resolver, not a broken server.
ai: It says "just update the DNS record" as if it were instant. Old answers live in caches until their TTL runs out, and some clients keep them even longer.
do: Run `dig +trace` on a domain and match each line to a step in the visual. Then look up its TTL and say how long a bad change would hurt.
q: You're moving a server to a new IP on Friday. What do you do on Thursday?
a: Lower the TTL, so that by Friday most caches only hold the old answer briefly. Keep the old server running until traffic to it dries up, then raise the TTL again.
got: You can explain why a DNS change works for you and not for your friend.
ref: How DNS works, as a comic | https://howdns.works/
ref: Mess with DNS: a safe place to experiment | https://messwithdns.net/
seq: P Phone smartphone; R Resolver globe; T Root_and_.example network; O Domain's_server server
P>R api.shop.example? :: The phone asks its resolver, usually run by the internet provider or a public service.
R>T who knows .example? :: On a cold cache, the resolver starts at the top and works down.
T>R ask this server :: The upper levels don't know the address. They know who to ask next.
R>O api.shop.example? :: Now it asks the server in charge of this exact domain.
O>R 203.0.113.10, TTL 300 :: The answer, plus permission to remember it for 300 seconds.
R>P 203.0.113.10 :: The phone gets its address.
R# cached for 300 s :: For five minutes, everyone using this resolver gets the saved answer. That includes a wrong one.

== tcp | 1 | TCP, UDP and lost packets
what: The internet delivers small **packets** and promises nothing: they can vanish, repeat or arrive out of order. **TCP** builds a reliable stream on top. It numbers the bytes, confirms them, resends lost ones and slows down when the network is crowded.
The price is a **round trip** to say hello before any data moves, and waiting whenever something is lost. **UDP** skips all that: send and hope. Video calls prefer it, because a late frame is useless.
know: An app that feels fine on Wi-Fi and terrible on a train is meeting packet loss. The bandwidth may be fine. The resending and waiting is what hurts.
ai: It opens a new connection for every call. Each one pays the handshake again, and on a slow mobile link that can cost more than the request itself.
do: Capture one request with Wireshark or `tcpdump`. Find the three handshake packets. Then add delay and loss with a network conditioner and watch the retransmissions appear.
q: Two servers are 100 ms apart, there and back. How long until the first byte of the answer on a new plain TCP connection? And on one that's already open?
a: New: 100 ms for the handshake plus 100 ms for request and answer, so 200 ms. Already open: 100 ms. That's why clients keep connections open and reuse them.
got: You can explain why reusing connections speeds up an app without any faster internet.
ref: TCP building blocks (HPBN) | https://hpbn.co/building-blocks-of-tcp/
ref: Beej's guide to network programming | https://beej.us/guide/bgnet/
seq: C Phone smartphone; S Server server
C>S SYN :: "Can we talk?" The first packet carries no data.
S>C SYN-ACK :: "Yes. Can you hear me?" One round trip has now passed.
C>S ACK + packet 1 :: "Yes." Data can finally start.
C~S packet 2 :: This one is lost in a tunnel. Nobody tells the phone.
C>S packet 3 :: This one arrives, but the server can't hand it to the app yet. Packet 2 is missing.
S>C still waiting for 2 :: The server keeps repeating what it needs.
C>S packet 2 again :: The phone resends it.
S# 1, 2, 3 in order :: Now everything is delivered in order. The app never saw the drama, only the delay.

== tls | 1 | TLS and certificates
what: **TLS** is the S in HTTPS. It gives you three things: nobody can **read** the traffic, nobody can **change** it unnoticed, and you know **who** you're talking to.
That last part comes from a **certificate**: a statement that this key belongs to this domain, signed by an authority your device already trusts. Both sides then agree on a fresh secret key without ever sending it.
TLS protects data on the way. It says nothing about whether the server is honest or its code is safe.
know: Certificate pinning is you telling the app to trust only certain keys, not every authority on the phone. An expired certificate that breaks every old app version is the same coin's other side.
ai: Faced with a certificate error, it offers code that accepts every certificate. The error disappears, and now anyone on the café Wi-Fi can sit in the middle.
do: Run `openssl s_client -connect example.com:443` and find the issuer and the expiry date. Then put a proxy such as mitmproxy between your own test app and the internet, and explain exactly why it can or can't read the traffic.
q: A phishing site shows the padlock. How is that possible?
a: The padlock means the connection is private and the domain matches the certificate. Anyone can get a certificate for a domain they own, including a misleading one. It never meant "trustworthy".
got: You can say which of read, change and who fails when certificate checks are turned off.
ref: The illustrated TLS 1.3 connection, byte by byte | https://tls13.xargs.org/
ref: How HTTPS works, as a comic | https://howhttps.works/
seq: P Phone smartphone; M Someone_on_the_Wi-Fi venetian-mask; S Server server
P>S hello + my half of a key :: The phone sends the public half of a fresh key pair. The person in the middle can see this, and it doesn't help them.
S>P my half + certificate :: The server answers with its half and proof of who it is, signed with its private key.
P# check signature and domain :: Is it signed by an authority I trust? For this exact domain? Not expired?
P# same secret on both sides :: Each side combines its private half with the other's public half and gets the same secret. The secret never crossed the network.
P>S encrypted request :: In TLS 1.3 all this costs one round trip.
M#! copies it all, reads nothing :: The snooper can record everything and has only noise.
M!P my own certificate :: If they pose as the server, the certificate check fails, unless someone switched that check off.

== http | 1 | HTTP properly
what: HTTP is a simple contract: a **method**, a path, headers and a body go in. A **status code**, headers and a body come out.
The methods are promises. **GET** changes nothing, so it's safe to cache and repeat. **PUT** and **DELETE** are **idempotent**: doing them twice ends the same as once. **POST** promises nothing, so a blind retry can create two orders.
Codes tell the client what to do next: 2xx worked, 4xx you must change something, 5xx the server failed and a retry may help.
know: You've handled these codes in every app. Now you decide them. If you return 200 with `{"error": ...}` inside, every client, cache and monitor thinks all is well.
ai: It returns 500 for bad input, or 200 for failures, and leaks the stack trace in the body. All three make clients retry the wrong things and help attackers.
do: Pick five endpoints of any public API. For each, say which are safe to retry after a timeout and why. Then find one whose status code you'd change.
q: The phone sends `POST /payments` and the connection drops before the answer. Did the payment happen?
a: You can't know. The request may have been lost on the way there, or the answer on the way back. That one uncertainty is behind [[idem|idempotency keys]] and half of distributed systems.
got: You can pick the right status code for ten awkward cases and defend each one.
ref: HTTP on MDN | https://developer.mozilla.org/en-US/docs/Web/HTTP
ref: The HTTP standard, RFC 9110 | https://www.rfc-editor.org/rfc/rfc9110.html
decide: What should this endpoint return?
@1 Did the request do what was asked?
Yes -> 2
No -> 3
@2 Is the work finished?
Yes, and I'm returning something -> =**200 OK**, or **201 Created** if a new thing now exists.
Not yet, it's queued -> =**202 Accepted**, plus a way to check on it later.
@3 Whose problem is it?
The client's -> 4
Ours -> 5
@4 What's wrong with it?
We don't know who they are -> =**401 Unauthorized**. The name is misleading: it means "not logged in".
We know them, and they may not do this -> =**403 Forbidden**. Use **404** if even its existence is a secret.
The data is malformed or invalid -> =**400** or **422**, with a message that says which field.
It clashes with the current state -> =**409 Conflict**, such as a username that's taken.
Too many requests -> =**429 Too Many Requests**, with a `Retry-After` header.
@5 Is it likely to pass soon?
Yes, we're overloaded or restarting -> =**503 Service Unavailable**, with `Retry-After` if you can.
No, it's a bug -> =**500**. Log the details for yourself and give the client only an id to quote.

== latency | 1 | Latency has a speed limit
what: **Bandwidth** is how much fits through the pipe. **Latency** is how long the trip takes. You can buy bandwidth. Latency is limited by the speed of light in glass, about 200 km per millisecond.
A round trip between Singapore and Frankfurt can't beat roughly 100 ms, and real routes take longer. So the winning move is **fewer round trips** and **shorter distances**, not faster servers.
know: A screen that makes six calls one after another feels slow everywhere and awful abroad. You've felt this. The fix is often an API designed around the screen.
ai: It writes calls in a neat sequence with `await` after `await`. Each line is fine. Together they multiply the round trip by the number of lines.
do: Find a screen in any app that makes several calls. Draw them on a timeline. Mark which ones truly depend on an earlier answer, run the rest together, and measure.
q: A page needs 6 calls at 150 ms each. What does it cost in sequence, in parallel, and as one combined endpoint?
a: In sequence 900 ms. In parallel about 150 ms, a bit more for the slowest. Combined, about 150 ms with fewer things to fail. The server still has to do the same work, but close to the data, where a trip takes under a millisecond.
got: You can estimate a screen's best possible load time by counting round trips, before writing any code.
ref: Primer on latency and bandwidth (HPBN) | https://hpbn.co/primer-on-latency-and-bandwidth/
ref: Latency numbers over the years (interactive) | https://colin-scott.github.io/personal_website/research/interactive_latency.html
sim: latency
bars: Rough times, on a log scale | ns | log
Read from memory | 100 | 100 ns
Read from an SSD | 100000 | about 0.1 ms
Trip inside a data centre | 500000 | about 0.5 ms
Phone on 4G, there and back | 50000000 | about 50 ms
Between continents and back | 150000000 | about 150 ms

== lb | 3 | Load balancers and proxies
what: A **load balancer** stands in front of many copies of your server and hands out requests. It also runs **health checks** and stops sending traffic to a dead copy. That's how a service survives losing a machine.
It only works well if servers are **stateless**: any copy can serve any request, because nothing important lives in one server's memory.
A **reverse proxy** is the general form: one front door that can also end TLS, cache, limit and log. A **CDN** is a front door copied all over the world.
know: You've called one URL for years and never known which machine answered. If a user is logged out at random, suspect a login stored in just one server's memory.
ai: It keeps sessions, uploads or counters in a local variable. Perfect with one copy. With three, users lose their session two times out of three.
do: Run three copies of a small server behind nginx or HAProxy. Kill one under load and count the failed requests. Then tune the health check until you lose fewer.
q: A health check calls the database. The database has a hiccup. What happens next?
a: Every copy fails its check at once, the balancer removes them all, and a hiccup becomes a full outage. Check only what makes this one copy unfit, and treat shared dependencies separately.
got: You can say what makes a server safe to kill at any moment.
ref: Load balancing, visually | https://samwho.dev/load-balancing/
ref: nginx as a load balancer | https://nginx.org/en/docs/http/load_balancing.html
sim: lb

== realtime | 0 | Polling, SSE, WebSockets and push
what: HTTP is ask-and-answer. When the server has news, you need another way.
- **Polling:** ask every few seconds. Simple, wasteful, often good enough.
- **Server-sent events (SSE):** one long response the server keeps adding to. One direction only.
- **WebSocket:** a two-way open line. Powerful, and now every server holds live connections.
- **Push notification:** the phone maker's own channel. Works when the app is closed, with no promise of delivery.
know: You've used push services and know messages arrive late or never. So treat push as a hint to "go and fetch", never as the data itself.
ai: It picks WebSockets for everything "live". It skips reconnecting, missed messages, and what happens when a deploy drops 50,000 connections that all come back at once.
do: Build one live counter three ways: polling, SSE and WebSocket. Turn on airplane mode for a minute, then off. Which one recovers by itself, and what did each miss?
q: Why is scaling WebSockets harder than scaling plain HTTP?
a: Each connection is tied to one server, so servers aren't interchangeable. You need a shared channel to reach a user on another server, and a plan for thousands reconnecting together.
got: You can choose one of the four in a sentence, including why not the others.
ref: WebSockets on MDN | https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API
ref: Server-sent events on MDN | https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events
decide: Which one do you need?
@1 Must it reach a user whose app is closed?
Yes -> =**Push notification**, then let the app fetch the real data when it opens.
No -> 2
@2 Does the client also send many messages quickly?
Yes, like chat or a game -> =**WebSocket**. Plan for reconnects and missed messages from day one.
No, it mostly listens -> 3
@3 Is news every 10 to 30 seconds fresh enough?
Yes -> =**Polling**. Boring, easy to run, easy to debug.
No -> =**Server-sent events**. One direction, plain HTTP, and browsers reconnect by themselves.
