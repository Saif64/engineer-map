== mradio | 3 | The network in a pocket
what: On a desk a network is on or off. In a pocket it's something in between, all day.
- It **switches** from Wi-Fi to mobile when you leave the house, and your open connections break.
- It's **there but useless**: full bars in a crowded stadium, nothing gets through.
- It **lies**: the hotel's Wi-Fi answers every request with its own login page.
- It **sleeps** between requests and needs time to wake.
So don't ask "am I online?". Try, with a time limit, and handle the answer.
know: You've seen "connected" with nothing loading. The system only knows that there's a link, not that your server can be reached.
ai: It checks connectivity first and then sends without a time limit. The check passes, and the request hangs forever.
do: Use your app for a day with a bad network: 400 ms delay, 5% loss, 200 KB per second. Then walk out of the house in the middle of a payment.
q: A connectivity check says "online". What do you know now?
a: That there was a network a moment ago. Not that your server answers, not that it will in a second. Use it as a hint for when to try again, never as permission to skip handling errors.
got: You test on a bad network by default, and you can say what each request does after 10 seconds of silence.
ref: Android: monitor connectivity and its limits | https://developer.android.com/training/monitoring-device-state/connectivity-status-type?hl=en
ref: High performance browser networking: mobile networks | https://hpbn.co/mobile-networks/
seq: P Phone smartphone; W Hotel_Wi-Fi wifi; M Mobile_network globe; S Your_server server
P>W connected :: The bars are full. The system says "online".
P>W GET /balance :: The request leaves the phone.
W!P 200 OK, a login page :: The hotel answers instead of your server. Over HTTPS this fails as a certificate error. Over HTTP you'd read a web page as a balance.
P# that's not my format :: Check what you got, not only the status code.
P>M use mobile data instead :: The system may switch by itself. Old connections break when it does.
P>S POST /payments, key 7f3a :: A new connection has to be opened first.
S~P 201 created :: The answer gets lost as the lift doors close.
P# no answer after 10 s :: Did it work? The phone can't know.
P>S POST /payments, key 7f3a :: The same key, so asking again is safe.

== mretry | 3 | Retrying without paying twice
what: The answer didn't come. Three things may have happened: the request never arrived, it's still being worked on, or it's done and only the answer was lost. From the phone they look **the same**.
So every request that changes something carries a key that stays the same for one **intention**. On a phone there's an extra rule: **save the key to disk before the first try**. Otherwise a killed app comes back with a new key and pays again.
Wait longer after each failure, with some randomness, and stop at some point.
know: You've met [[../idem|idempotency]] and [[../retry|backoff]] on the server's side. This is where the key is born.
ai: It creates the key inside the send function, or keeps it only in memory. Both work until the app is restarted.
do: Send a payment, and kill the app after the request left and before the answer came. Start again. The server must show one payment, and your app must show "sent".
q: The user sees "waiting" and starts the same payment again by hand. Is that a retry?
a: To the app it's a new intention with a new key, and the server would accept both. Only the screen can prevent this. Show the waiting payment clearly, and ask "again?" when amount and recipient are the same.
got: You can kill the app at any moment of a payment, and it still happens exactly once.
ref: Designing robust APIs with idempotency (Stripe) | https://stripe.com/blog/idempotency
ref: Timeouts, retries and backoff with jitter (Amazon) | https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/
spot: The app can be killed at any line. Which line leads to a second payment?
Future<void> send(Payment p) async {
!  final key = newKey();
  final answer = await api.pay(p, key: key);
  await db.markSent(p.id, answer.id);
}
=> The key lives only in memory. If the app is killed while it waits, the next try makes a new key. Create the key when the person taps, save it with the payment in the outbox, and read it from there.

== mpush | 3 | Push, from server to screen
what: Your server can't call a phone. It asks **Apple or Google**, who keep one connection to each phone for all apps. They deliver when they can.
Three facts shape everything:
- A push may be **late, twice or never**. The phone was off, the user said no, or the system saved battery.
- It's **small**: 4 KB.
- It can be **seen**: it lies on a locked screen.
So a push says "something changed", and the app asks the server **what**. Never put the only copy of anything into a push.
know: The token you send to your server is an address, and it changes. Old addresses pile up until you remove those that Apple or Google report as gone.
ai: It puts the new balance into the push and shows it. The pushes arrive in the wrong order, and the older balance wins.
do: Send ten pushes to a phone in airplane mode, then turn the network on. Count what arrives. Do it with one shared collapse key and without.
q: Payments are confirmed by push only. What's wrong?
a: Some people never get it, and they may pay again. The truth must be readable at any time: the app asks for the status when it opens. The push only makes it faster.
got: Your app is correct with every push switched off. It's only slower.
ref: Firebase: message types and limits | https://firebase.google.com/docs/cloud-messaging/customize-messages/set-message-type?hl=en
ref: Apple: pushing background updates | https://developer.apple.com/documentation/usernotifications/pushing-background-updates-to-your-app
seq: S Your_server server; G Apple_or_Google globe; P Phone smartphone; A Your_app box
A>S my address is T1 :: The token. It can change after a restore or a reinstall.
S>G to T1: "payment changed" :: No amount and no name. Only a reason to look.
G# the phone is off, keep it :: For a while, and perhaps only the newest one.
G>P delivered :: Minutes or hours later.
P>A wake up for a moment :: If the system agrees. Force-quit apps and battery savers may prevent it.
A>S what's the status? :: The app fetches the truth itself.
S>A paid, 50, at 14:02 :: Now it's current, whatever order the pushes came in.
S>G to T0: "payment changed" :: An old address of a phone that was replaced.
G!S T0 no longer exists :: Remove it. A growing list of dead addresses hides real problems.

== mpay | 0 | Smaller, fewer, later
what: Every request costs waiting time, battery and somebody's paid data. Three levers, in this order:
- **Fewer:** ask once for what the screen needs. Reuse answers that haven't changed.
- **Smaller:** only the fields you show, compressed, pictures in the right size.
- **Later:** what isn't needed now waits for Wi-Fi or for the next request.
HTTP helps you for free. With an **ETag**, the server can answer "not changed" in a few bytes.
know: The API returns 60 fields and the list shows four. Multiply by 200 rows and 30 refreshes a day.
ai: It switches to a binary format to save bytes, while the same screen loads two megabytes of pictures.
do: Record all traffic of your app's first minute. Sort by size. Say for each of the top ten whether it was needed, needed now, and needed in that size.
q: You have 100 ms of server time to save, or one fewer round trip on a slow mobile network. Which one?
a: The round trip, usually. On a bad network one can cost several hundred milliseconds. Waking the radio and opening a connection come on top.
got: You know how many bytes and requests your app needs for a normal day.
ref: HTTP caching, RFC 9111 | https://www.rfc-editor.org/rfc/rfc9111.html
ref: Android: optimize network access | https://developer.android.com/develop/connectivity/network-ops/network-access-optimization?hl=en
bars: One home screen, loaded four times a day, in KB per day (example) | KB
Everything, every time | 8800 | 2,200 KB each time, mostly pictures
Pictures in the right size | 1900 | the biggest step, and no change to the API
And cached with ETags | 640 | after the first load most answers are "not changed"
And only the fields we show | 520 | worth doing, but last

== mrt | 0 | Live updates on a phone
what: A live price, a driver on a map, a chat: the server has news and the phone should show it now. While the app is open, a **WebSocket** or **server-sent events** do that well. When it's closed, the system ends your connection, and only **push** is left.
So you always need three parts: a live connection for "open", push for "closed", and a **catch-up** for the time in between.
The catch-up is what people forget. After each reconnect, ask "what did I miss since number 118?"
know: A chat that shows new messages but not those sent while you were in the lift has no catch-up.
ai: It opens a socket and listens. It leaves out the heartbeat, the reconnect, the gap and what happens in the background.
do: Build a live counter. Then switch networks, lock the phone for five minutes and come back. The number must be right each time, and you must know how it got right.
q: The socket says "connected", but nothing has arrived for two minutes. Is everything fine?
a: You can't tell. A connection can be dead without either side noticing, for example after a network switch. Send a small ping. No answer means close it, open a new one and catch up.
got: You can lose the network at any moment and never miss or double an event.
ref: MDN: server-sent events | https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events
ref: The WebSocket protocol, RFC 6455 | https://www.rfc-editor.org/rfc/rfc6455.html
seq: P Phone smartphone; S Server server
P>S connect, last seen: 117 :: The phone always says where it stopped.
S>P 118: price 42 :: Every event has a number.
P>S ping :: Every 30 seconds or so: are you still there?
S>P pong :: Without this, a dead connection looks like a quiet one.
S~P 119: price 44 :: The phone changes from Wi-Fi to mobile. The event is lost, and nobody notices.
P>S ping :: No answer this time.
P# no pong: close, wait a little, reconnect :: With a random wait, so a million phones don't return at once.
P>S connect, last seen: 118 :: The gap is visible, because events have numbers.
S>P 119, 120, 121 :: First what was missed, then live again.

== mbff | 0 | APIs shaped for screens
what: A phone screen often needs data from five services. If the phone calls all five, it waits for the slowest and knows too much about your insides.
A **backend for frontend** is a small server layer that belongs to the app team. It collects, trims and answers with exactly one screen's worth.
One step further is **server-driven UI**: the server sends which blocks to show, in which order, and the app knows how to draw each block. You can change a screen without a release. But you've built a small language that old apps must understand forever.
know: A banner that marketing can change without you is server-driven UI. The question is how far you let it grow.
ai: It designs a format that can describe any screen. That's a slow, untyped copy of the toolkit you already have.
do: Take your home screen. Write the one answer it would like to get. Compare it with the calls it makes today: number, bytes, waiting time.
q: The server sends a block type that an old app doesn't know. What should the app do?
a: Leave it out and draw the rest, and report it. That rule must be in the very first version, because you can't add it later to apps that are already out there.
got: You can say what your app decides and what the server decides, and why the line is there.
ref: Backends for frontends (Sam Newman) | https://samnewman.io/patterns/architectural/bff/
ref: Server-driven UI basics (Apollo) | https://www.apollographql.com/docs/graphos/schema-design/guides/sdui/basics
arch: P Phone smartphone 0,1; B Backend_for_the_app server-cog 1,1; A Accounts landmark 2,0; T Payments database 2,1; O Offers star 2,2
P>B home screen, please :: One request over the slow network.
B>A balance? :: Inside the data centre, calls take a millisecond or so.
B>T last five payments? :: At the same time as the others.
B>O offers? :: This one is slow today.
O!B no answer after 300 ms :: The layer decides: go on without offers.
B>P one answer, four kilobytes :: Shaped for this screen, with the names the app uses.
P!A ask every service directly :: The other way: five slow round trips, and the phone knows your insides.
