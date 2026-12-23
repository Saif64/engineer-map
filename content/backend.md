== anatomy | 0 | Anatomy of a backend
what: Almost every backend, in any language, has the same shape. An **edge** parses the request and checks who is asking. The **domain** makes the decisions and holds the rules. **Adapters** talk to the outside: database, queue, other services.
Keep the rules in the middle, knowing nothing about HTTP or SQL. Then you can test them alone, and replace the outside without touching them.
Anything from outside is untrusted until the edge has checked its type, size and range.
know: It's the same split as UI, state management and repository in a clean app. The controller is a screen without pixels.
ai: It puts rules in the controller, copies them to a second endpoint, and changes only one later. Now the rule depends on which door you came in through.
do: Take any small backend you wrote. Find one business rule and count the places it lives. Move it to one place, with a test that needs no server and no database.
q: The mobile app already checks that the amount is positive. Why check again on the server?
a: Because anyone can send a request without your app. Client checks are for comfort. Server checks are the rule.
got: You can open an unfamiliar backend and find the edge, the domain and the adapters quickly, or say why you can't.
ref: The twelve-factor app | https://12factor.net/
ref: Hexagonal architecture, from its author | https://alistair.cockburn.us/hexagonal-architecture
arch: U Client smartphone 0,0; E Edge shield 1,0; M Domain_rules cpu 1,1; D Database database 0,2; Q Queue list-ordered 1,2; X Partner_API globe 0,1
U>E raw request :: Anything can be in here. Treat it as hostile until checked.
E>E who are you? is this valid? :: The edge authenticates, checks the shape and size, and turns bytes into proper types.
E>M transfer(from, to, 50) :: The domain gets clean values. It doesn't know HTTP exists.
M>M may this happen? :: All the business rules live here, in one place.
M>D save it :: Through an adapter. Swap the database and the rules don't change.
M>Q "transfer done" :: Slow follow-up work goes to a queue, so the user doesn't wait for it.
M>X tell the partner :: Another adapter, for something you don't control and must expect to fail.

== contract | 2 | API contracts
what: An API is a promise to people you'll never meet, including your own app versions from two years ago. Design it from the caller's side.
- Name things, not actions: `POST /transfers`, not `/doTransfer`.
- Return errors with a stable **code** for machines and a message for people.
- **Page** every list from day one. Prefer a **cursor** ("after this item") to page numbers.
- Only **add**. Removing or renaming a field breaks someone.
know: You can't force users to update an app. So you already know the pain of an API change that breaks the old version. Now you're the one who can prevent it.
ai: It happily renames a field and updates every caller in the repo. It can't see the million installed apps that aren't in the repo.
do: Write the contract for a small money-transfer API as an OpenAPI file, before any code: create, fetch, list, and every error. Then ask a friend to use it from the file alone and note each question they ask.
q: Page numbers and a busy list: what goes wrong when new items arrive while someone scrolls?
a: Everything shifts down by one, so the next page repeats an item. When items are deleted, one gets skipped. A cursor points at an item, not a position, so it doesn't drift.
got: You can review an API and list what will be painful to change in a year.
ref: Google's API design guide | https://cloud.google.com/apis/design?hl=en
ref: Problem details for HTTP errors, RFC 9457 | https://www.rfc-editor.org/rfc/rfc9457.html
seq: O Old_app_v1 smartphone; N New_app_v2 smartphone; A API server
O>A GET /me :: An app version from last year is still on many phones.
A>O { name } :: It reads `name`. All good.
A# add full_name, keep name :: Safe change: add a field, remove nothing.
N>A GET /me :: The new app version asks.
A>N { name, full_name } :: It uses the new field.
O>A GET /me :: The old app asks again.
A>O { name, full_name } :: It ignores the field it doesn't know. Nobody broke.
A#! rename name :: Unsafe change: the field the old app reads is gone.
A!O { full_name } :: Every old install now shows a blank name or crashes, and you can't update those phones.

== idem | 2 | Idempotency
what: **Idempotent** means doing it twice has the same effect as doing it once. Networks lose answers, so clients must retry. Without protection, a retry can charge someone twice.
The fix: the client creates a unique **idempotency key** for each intention and sends it with every attempt. The server stores the key together with the result. If the key shows up again, it returns the saved result and does nothing new.
Saving the key and doing the work must happen in the **same transaction**, or a crash between them brings the bug back.
know: The user taps Pay in a lift, the spinner hangs, and they tap again. The app must create the key once per intention, before the first tap goes out, and reuse it on each retry.
ai: It writes "look for the key, and if it's not there, insert it". Two retries at the same moment both find nothing. Only a unique constraint in the database really decides who was first.
do: Build a payment endpoint with a key. Then attack it: 50 parallel requests with one key, a crash between the work and the reply, and the same key with a different amount. End with one charge every time.
q: The same key arrives with a different amount. What should the server do?
a: Refuse it, with a 409 or 422. The key stands for one exact intention, so store a fingerprint of the request beside it. Returning the old result silently would hide a client bug.
got: You can explain what the key must cover, who creates it, how long it lives and why the database must enforce it.
ref: Designing robust APIs with idempotency (Stripe) | https://stripe.com/blog/idempotency
ref: Implementing idempotency keys in Postgres (Brandur) | https://brandur.org/idempotency-keys
sim: idem
seq: P Phone smartphone; S Server server; D Database database
P>S pay 50, key=a1 :: The user taps Pay. The app made the key before sending.
S>D save charge + key a1 :: One transaction holds both the charge and the key.
S~P 200 OK :: The answer is lost. The phone knows nothing.
P>S pay 50, key=a1 :: So it retries with the same key.
S>D insert key a1 :: The unique constraint says no: this key already exists.
D>S already done, result #77 :: The saved result comes back instead of a second charge.
S>P 200 OK, #77 :: The user paid once, however often the app asked.

== states | 0 | State machines for real life
what: Orders, payments and accounts move through **states**. If you write down the allowed moves, whole groups of bugs become impossible.
A payment might go `created → pending → succeeded` or `failed`, and later `refunded`. Nothing goes from `failed` to `refunded`. Every state needs a way out, above all `pending`: who moves it on if the partner never answers?
know: This is Bloc or MVI for the server. Same rule: one state at a time, and only known events may change it. The difference is that these states live for years and are worth money.
ai: It adds booleans: `isPaid`, `isFailed`, `isRefunded`. Three booleans give eight combinations, and most of them make no sense. Sooner or later one of those lands in your database.
do: Draw the states of a refund, including timeouts and a partner that answers twice. Then enforce the moves in the database: `UPDATE ... SET state='succeeded' WHERE id=? AND state='pending'`.
q: A payment has been `pending` for two days. What was missing from the design?
a: A way out of waiting. Every waiting state needs a deadline and something that acts on it, such as a job that asks the partner for the truth and then settles or fails the payment.
got: You can hand someone a state diagram, and they can't find a stuck or impossible state.
ref: Statecharts, an introduction | https://statecharts.dev/
ref: How Stripe models a payment's life | https://docs.stripe.com/payments/paymentintents/lifecycle
arch: C Created circle-plus 0,0; P Pending hourglass 1,0; S Succeeded circle-check 1,1; F Failed circle-x 0,1; R Refunded undo-2 1,2
C>P sent to partner :: The only way out of "created".
P>S partner says yes :: One happy ending.
P>F partner says no :: One unhappy ending. Both are final answers.
P>P no answer yet :: The dangerous one. Without a deadline, money sits here forever.
P>F deadline passed, partner checked :: A scheduled job asks the partner for the truth and closes it.
S>R refund approved :: Only a payment that succeeded can be refunded.
F!R refund :: Not an allowed move, so the database refuses it. A whole kind of fraud is gone.

== mono | 0 | Monolith or microservices
what: A **monolith** is one deployable program. **Microservices** are many small ones that talk over the network. Splitting buys one main thing: **teams that can ship without waiting for each other**.
The price is high. A function call becomes a network call that can fail. One transaction becomes a [[outbox|saga]]. One log becomes twenty.
A good default is a **modular monolith**: one program with strict walls inside. Split a module out only when you can name the pain it removes.
know: Splitting an app into packages gives you walls without a network between them. That's a modular monolith. Imagine every import could time out, and you have microservices.
ai: Ask for a "scalable architecture" and it draws twelve services, for a product with no users. It copies what large companies show, not the problems that made them do it.
do: Take a system you know and draw its modules. For each wall ask: do the two sides change together? Must their data be consistent at the same moment? Two yeses mean don't split there.
q: Two services share one database. What have you really built?
a: A distributed monolith. You pay for the network and still can't change a table without breaking the other team. A service boundary is only real if the data is private too.
got: You can argue against microservices and for them, for the same product, at different sizes.
ref: Monolith first (Martin Fowler) | https://martinfowler.com/bliki/MonolithFirst.html
ref: Microservices guide (Martin Fowler) | https://martinfowler.com/microservices/
decide: Should you split this module out?
@1 What hurts today?
Nothing yet, but we'll need to scale -> =**Don't split.** Run more copies of the monolith. That goes a very long way.
Teams block each other's releases -> 2
One part needs very different hardware or scaling -> 3
@2 Is the module's data already separate from the rest?
No -> =**Build the wall inside first.** Separate the data and the interface within the monolith. Splitting now would only add a network to the mess.
Yes -> =**A good candidate.** You have a clean wall and a real reason. Split this one and learn from it before the next.
@3 Can it run as a background worker from the same codebase?
Yes -> =**Do that.** Same code, a second kind of process. Most of the benefit, little of the cost.
No -> =**Split it out,** and plan for the network between them to fail.

== styles | 0 | REST, GraphQL and gRPC
what: Three ways to shape an API, with different strengths.
- **REST:** things and standard verbs. Easy to cache, easy to debug, everyone knows it.
- **GraphQL:** the client asks for exactly the fields it needs in one request. Great for varied screens, harder to cache, limit and secure.
- **gRPC:** call a remote function with a strict, compact format. Great between services, awkward in browsers.
know: You've probably fought a REST endpoint that returned too much for a small screen, or called five of them for one page. That's the exact pain GraphQL trades for more server complexity.
ai: It picks by popularity, and forgets GraphQL's costs: one request can ask for something enormous, and errors usually come back with status 200.
do: Take one real screen. Write the request for it in all three styles. List what the server must protect itself from in each.
q: Why does GraphQL need its own kind of rate limiting?
a: One request can be tiny or gigantic, so counting requests means little. You limit by depth or by estimated cost.
got: You choose per boundary (public, mobile, internal), not one style for the whole company.
ref: GraphQL: introduction | https://graphql.org/learn/
ref: gRPC: introduction | https://grpc.io/docs/what-is-grpc/introduction/
decide: Who is calling this API?
@1 Who is on the other side?
Outside developers -> =**REST.** Every language and tool understands it, and it caches well.
Our own apps with many different screens -> 2
Our own services -> 3
@2 Do screens change faster than the backend can add endpoints?
Yes -> =**GraphQL,** with limits on depth and cost from day one.
No -> =**REST,** perhaps with a few endpoints shaped for the busiest screens.
@3 Is there a lot of traffic, or streaming?
Yes -> =**gRPC.** Compact, strict types, streaming built in.
No -> =**REST** is fine. Use what the team can debug at 3 a.m.
