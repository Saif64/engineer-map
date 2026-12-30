== mradio | 3 | The network in a pocket
what: On a desk a network is on or off. In a pocket it's something in between, all day.
- It **switches** from Wi-Fi to mobile when you leave the house, and your open connections break.
- It's **there but useless**: full bars in a crowded stadium, nothing gets through.
- It **lies**: the hotel's Wi-Fi answers every request with its own login page.
- It **sleeps** between requests and needs time to wake.
So don't ask "am I online?". Try, with a time limit, and handle the answer.
know: You've seen "connected" with nothing loading. The system only knows that there's a link, not that your server can be reached.
part: The question that has no answer
Many apps begin a request like this: "if the phone is online, send it, otherwise show an error". It reads well, and it's wrong in both directions. The phone can say "online" while nothing gets through. It can also say "offline" one second before the train leaves the tunnel.
The reason is that your request has to pass several links, one after the other. First from the phone to a router or a mobile mast. Then from there to the internet. Then to your server, which has to be awake and willing. The bars at the top of the screen describe the **first** link only.
The system tries to look a little further, and it's honest about the limits:
- **Android** separates two facts about a network. `NET_CAPABILITY_INTERNET` means the network is meant to reach the internet. `NET_CAPABILITY_VALIDATED` means the system probed it and really got through. The second is the better one, and it still says nothing about **your** server.
- **iOS** has `NWPathMonitor`. Its answer "satisfied" means a path is available for opening connections. Whether anyone answers at the other end is open.
quiz: The phone says that it's online. What do you really know?
- Your request will reach the server. :: The check looks at the first link only, and your request needs all of them.
* There was a network a moment ago. :: That's a hint for when to try, never a reason to skip handling errors.
- The connection is good. :: In a crowded stadium you can have full bars, and nothing gets through.
part: The network that lies
Hotels, trains and airports often use a **captive portal**. That's a Wi-Fi that lets you join, but catches your requests until you've logged in on its web page.
With HTTPS, your app notices at once. The portal can't prove that it's your server, so the secure connection fails with a certificate error. With plain HTTP, the portal can simply answer: status 200, "everything is fine", and a web page as the content. An app that checks only the status code tries to read a balance out of that page.
So check what you got, and not only that you got something. Is it the format you expect? Does it have the fields you need? If not, treat it like no answer.
film: Connected to what?
P icon:smartphone 1,6 22x36 Phone
W icon:wifi 26,6 22x36 Router
I icon:globe 51,6 23x36 Internet
S icon:server 77,6 22x36 Server
~t chip 1,52 26x18 what's my balance?
o chip 1,82 98x11 The phone shows: connected
> P hot; W good; o good; I dim; S dim :: The phone has joined the hotel's Wi-Fi. That's one link out of three, and the phone already shows full bars.
> t show :: Your app asks for the balance over plain HTTP.
> P plain; t 26,52; W hot :: The router gets the request. Nobody has logged in here yet, so it doesn't pass anything on.
> t bad "hotel login" :: Instead it answers by itself: status 200, and a web page that asks for a room number.
> t 1,52; W plain; P bad :: The page arrives where your app expected a balance. Your server never heard of the request.
> o bad "Connected, but to what?" :: The bars describe the first link. Only a real answer from your server proves all three.
part: The network that changes under you
An open connection is a pair of addresses: the phone's and the server's. Both ends use that pair to know which data belongs together. At home the phone has an address from your Wi-Fi. When you walk out, it moves to the mobile network and gets another one.
For the classic kind of connection, **TCP**, that's the end. The server's answers go to an address where nobody lives anymore. What hurts is the silence: your app often gets no error, because from its side the line is only quiet. A newer kind called **QUIC**, which HTTP/3 uses, gives each connection an id of its own, so it can survive the move. You can't count on it, because app, server and network must all support it.
film: Walking out of the door
W box 2,4 44x40 Home Wi-Fi
M box 2,56 44x40 Mobile network
p chip 8,20 32x18 phone, address A
S icon:server 75,32 24x36 Server
c fill 48,36 25x5
~d fill 48,60 25x5
~r chip 48,12 25x18 answer to A
> p hot; c good :: Your app has an open connection over Wi-Fi. Both ends know it as "address A and the server".
> p plain; S hot :: The app sent a request, and the server works on the answer.
> p 8,72 "phone, address B"; S plain :: You leave the house. The phone moves to the mobile network and gets a new address.
> r show bad; c bad :: The server sends its answer to address A. Nobody lives there anymore.
> p bad "still waiting" :: Often nobody tells the app. It waits for an answer that can't come.
> r hide; c hide; d show good; p good "phone, address B" :: A time limit ends the wait. The app opens a new connection from address B and asks again.
part: Silence needs a time limit
If you can't know, you have to decide how long to wait. A **timeout** is that decision. Libraries choose one for you, and their choices differ a lot:
- **Dart:** `HttpClient.connectionTimeout` is empty by default, so the operating system decides how long connecting may take. After that, nothing limits how long you wait for the answer.
- **OkHttp on Android:** 10 seconds each for connecting, reading and writing. There's no limit for the whole call, so a slow drip of data can go on and on.
- **URLSession on iOS:** 60 seconds without any new data, and 7 days for the whole transfer.
Set your own limit, by asking who is waiting. For a person looking at a spinner, about 10 seconds is a good start. For an upload in the background, minutes are fine.
Then be careful with the words. After a timeout you know that **no answer came**. You don't know that the request failed. For reading a balance, that makes no difference, so ask again. For sending money, it's the whole difference. [[mretry|Retrying without paying twice]] is about that case.
One more delay comes from the phone itself. The mobile radio sleeps to save battery. Android's documentation gives over 2 seconds for waking it up on a typical 3G phone. Newer networks are quicker, but the first request after a pause is still the slow one. [[mbatt|Battery, radio and heat]] has the details.
quiz: You send a payment, and your time limit runs out. What do you know now?
- The payment failed. :: Only your waiting ended. The server may have done the work.
- The server is down. :: The answer may just as well have got lost on the way.
* No answer came. :: That's all you know. For a balance, ask again. For money, it's the whole difference.
part: A worked example
The wallet shows a balance. This function treats the network as something in between:
``` Dart
Future<int?> fetchBalance(http.Client client) async {
  try {
    final r = await client
        .get(Uri.parse('https://api.example.com/balance'))
        .timeout(const Duration(seconds: 10));
    if (r.statusCode != 200) return null;
    final json = jsonDecode(r.body);
    if (json case {'cents': final int cents}) return cents;
    return null; // JSON, but not what we asked for
  } on Exception catch (e) {
    log('balance: no usable answer', error: e);
    return null;
  }
}
```
There's no "am I online?" in it. It tries. After 10 seconds it stops waiting. A hotel page over HTTPS fails in `get`. A page that slips through anyway fails in `jsonDecode`, because a web page isn't JSON. And the `if (json case ...)` line accepts only an answer that has a whole number called `cents`. Everything else becomes one result: no usable answer.
The screen then does the useful thing. It keeps the last balance with its age, "updated 20 minutes ago", and tries again when the system reports a new network. That's what a connectivity event is good for: **a hint that now is a good moment**.
part: Common mistakes
- **Checking first, sending after.** Between the check and the request, the lift door closes. You need the error handling anyway, so the check adds only a second way to be wrong.
- **No time limit.** The spinner turns until the person kills the app. You notice it in reviews ("it hangs"), never in your crash reports. Set a limit for the whole call.
- **Refusing to try because the system says "offline".** The report can be late or wrong. If a person taps "try again", try.
- **Testing only at your desk.** Office Wi-Fi hides every one of these cases. Make a slow network your normal test setting.
ai: It checks connectivity first and then sends without a time limit. The check passes, and the request hangs forever.
do: Meet a server that picks up and never speaks. You need only Dart, no phone.
1. Save this as `silent.dart`. It's a server and an app in one file:
``` silent.dart
import 'dart:io';

Future<void> main() async {
  final server = await ServerSocket.bind('127.0.0.1', 8080);
  server.listen((phone) {}); // picks up, says nothing
  print('asking');
  final client = HttpClient();
  final request = await client.get('127.0.0.1', 8080, '/');
  final answer = await request.close();
  print('got ${answer.statusCode}');
}
```
2. Run it with `dart run silent.dart`. It prints "asking" and then nothing, however long you wait. The connection is open, so no error ever comes. Stop it with Ctrl+C.
3. Change the line with `request.close()` to `request.close().timeout(const Duration(seconds: 3))` and run it again. After three seconds you get a `TimeoutException`. That's something your app can handle.
4. Now your own app, in an Android emulator. Make its mobile network slow, switch the emulator's Wi-Fi off, and use the app for ten minutes:
``` In a terminal
adb emu network delay 400
adb emu network speed edge
```
5. Turn on airplane mode in the middle of a request, on each screen. Write down what each one shows after 10 seconds. A spinner without an end is a bug you've just found. `adb emu network delay none` and `adb emu network speed full` set it back.
q: A connectivity check says "online". What do you know now?
a: That there was a network a moment ago. Not that your server answers, and not that the network will be there in a second. The check looks at the first link, and your request needs all of them. Use it as a hint for when to try again, never as permission to skip handling errors.
got: You test on a bad network by default, and you can say what each request does after 10 seconds of silence.
ref: Android: reading network state, and what "validated" means | https://developer.android.com/develop/connectivity/network-ops/reading-network-state?hl=en
ref: Android: monitor connectivity and its limits | https://developer.android.com/training/monitoring-device-state/connectivity-status-type?hl=en
ref: Apple: NWPathMonitor | https://developer.apple.com/documentation/network/nwpathmonitor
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
part: Three stories that look the same
You send 50 to Mina and the spinner turns. After 10 seconds there's still no answer. What happened to the money?
There are three possible stories. The request got lost on the way, so nothing happened. The server got it and is still working, so the payment is about to happen. Or the server finished, and only its answer got lost, so the money is gone.
Your app sees exactly the same thing each time: nothing. No clever code on the phone can tell the stories apart, because the difference is on the other side of the broken line.
Both simple reactions are wrong for one of them. "Give up" loses the payment in the first story. "Send it again" pays twice in the third.
film: Three stories, one silence
P icon:smartphone 1,30 20x36 Phone
S icon:server 79,30 20x36 Server
~a chip 24,4 24x11 pay 50
~b chip 24,42 24x11 pay 50
~c chip 24,80 24x11 pay 50
> P hot; a show; b show; c show :: You tap Pay. Follow the same request through three possible stories.
> P plain; a 44,4 bad "lost" :: Story one: the request gets lost on the way. The server never sees it.
> b 54,38 24x18 hot "still working" :: Story two: it arrives, and the server is slow. The payment is about to happen.
> c 54,76 24x18 good "50 paid" :: Story three: it arrives and the money moves.
> c 24,76 24x18 bad "answer lost" :: Then the answer gets lost on the way back. The payment is done, and the phone doesn't know.
> P bad; a dim; b dim; c dim :: This is all that the phone sees, in every story: nothing. So it has to do something that's right for all three.
part: One intention, one key
The way out is to make repeating harmless. An operation is **idempotent** if doing it twice has the same effect as doing it once. Reading a balance is like that by nature. Sending money isn't, so you have to build it.
You do it with an **idempotency key**. That's a long random text that your app creates for each payment and sends along, usually in a header. The server keeps a list of the keys it has seen, together with the results. A new key means a new payment. A known key means "I did this already", so it returns the saved result and moves no money.
Now one reaction fits all three stories: send it again with the **same key**. If the first request was lost, the second one does the work. If it was done, the second one only fetches the answer.
The key stands for what the person **meant**, not for one request. One tap on Pay is one intention, however many times the phone has to try. If the person really wants to send another 50, that's a second intention, and it gets a second key.
quiz: No answer came, so the app sends the payment again. Which key does it send along?
* The same key :: The server either does the work now or returns the saved result. The money moves once.
- A new key, because it's a new request :: The key stands for what the person meant, not for one request.
- None, because it's only a repetition :: Then the server can't tell a repetition from a second payment.
part: The phone's extra rule: write it down first
On a phone, your process can end at any moment. The system needs memory, the battery dies, or the person swipes the app away because "it hangs". That's most likely in the middle of a payment, because that's when it hangs.
If the key was only in a variable, it's gone. The app starts again, sees an unfinished payment, creates a **new** key and sends. To the server, that's a new payment.
So the order matters. First create the key and save it on disk, together with the payment. Then send. After a restart, read both from the disk and try again with the key you find there. Remove the entry only when the server has answered.
film: Killed while waiting
P box 2,4 46x92 Your app
d chip 8,70 34x18 disk: empty
k chip 8,24 34x18 key 7f3a
S box 60,4 38x92 Server
~m fill 66,24 26x18 50 paid
~n fill 66,60 26x18 50 paid again
> k hot :: Version one keeps the key only in memory. The person taps Pay.
> k plain; m show good :: The server books the payment. Before the answer arrives, the phone runs out of battery.
> P bad; k bad "gone" :: The process is gone, and the key with it.
> P plain; k hot "new key: b210"; n show bad :: The app starts again and tries once more, with a new key. The server has never seen it, so it pays again.
> n hide; m hide; k plain "key 7f3a"; d hot "disk: 7f3a" :: Version two writes the key to disk before it sends anything.
> P bad; k bad "gone"; m show good :: The same accident: the payment is booked, and the app dies.
> P plain; k good "key 7f3a"; d good; m good "known: 50 paid" :: The app reads the old key from the disk. The server recognises it and sends back the first result. One payment.
quiz: When do you save the key to the disk?
- When the server has answered :: The app may be killed before that, and then the key is gone.
- When the first try has failed :: A killed app gets no chance to save anything.
* Before the first try :: After a restart, the app finds the payment with its old key and can safely try again.
part: What to try again, and what not
Not every failure deserves another try. Ask one question: **could the same request succeed later?**
- **No answer, a timeout, a broken connection:** yes. Try again with the same key.
- **500, 502, 503, 504:** the server or something in front of it has trouble. Yes, after a pause.
- **429, "too many requests":** yes, but wait. The header `Retry-After` may say how long.
- **400, 403, 404, 422:** the server understood you and said no. The same request gets the same no. Stop, and tell the person.
- **401:** your login has expired. Renew it first, then try once more.
HTTP's own rules say the same in general words: a client shouldn't repeat a request by itself unless it knows that repeating is safe. The key is how you know. Check your HTTP library too: some repeat certain requests without asking you.
part: How long to wait
A server in trouble gets worse if everyone keeps knocking. So wait longer after each failure, for example 1, 2, 4 and 8 seconds. That's **exponential backoff**. Set an upper limit too, such as one minute.
Then add chance. Imagine that your server is down for a minute, and 100,000 phones lose it at the same moment. With equal pauses, they all come back in the same second and push it over again. If each phone picks a random time inside its pause, they arrive spread out. This randomness is called **jitter**.
And stop at some point. While a person is watching, two or three tries are enough. Then say "we'll keep trying" and give the work to the [[moff|outbox]], a list on disk of everything that still has to be sent. It can wait for hours.
part: A worked example
The wallet sends 50. Read the code as a promise to someone whose battery is at 1%:
``` Dart
Future<void> pay(String to, int cents) async {
  final p = Payment(key: uuid.v4(), to: to, cents: cents);
  await db.savePayment(p, state: 'waiting');
  await sendWaiting();
}

Future<void> sendWaiting() async {
  for (final p in await db.paymentsIn('waiting')) {
    final ok = await api.pay(p.to, p.cents, key: p.key);
    await db.setState(p.key, ok ? 'sent' : 'refused');
  }
}
```
`pay` runs once per tap. It creates the key and stores it before anything leaves the phone. `sendWaiting` creates nothing. It only reads what's written, so it can run again at any time: after a failure, when the network returns, and at every start of the app. `api.pay` returns `false` for a definite no. For silence it throws. The caller catches that, and the entry stays on "waiting".
Now kill the app at each line in your head. Before the save, nothing was promised and nothing is lost. After it, the entry waits for the next start. After the server's answer but before `setState`, the entry goes out again, and the server recognises the key.
part: Common mistakes
- **Creating the key inside the send function.** Each try gets a new key, so the key protects nothing. It works in every test where nothing fails. Create it where the person taps.
- **Making a key out of the content**, such as recipient plus amount. The second coffee on the same day looks like a repetition and is never paid. Use a random key.
- **Showing "failed" after a timeout.** The person pays again by hand, with a new key. Say "waiting for confirmation" as long as you don't know.
- **Trusting a key forever.** Servers forget old keys. Stripe, for example, may remove them once they're 24 hours old. If your entry is older than your server's limit, ask for its state before you send again.
ai: It creates the key inside the send function, or keeps it only in memory. Both work until the app is restarted.
do: Pay twice by accident, then make it impossible. You need Dart and two terminals.
1. Save the server. It remembers keys, and it takes five seconds to answer:
``` server.dart
import 'dart:io';

Future<void> main() async {
  final keys = <String>{};
  final server = await HttpServer.bind('127.0.0.1', 8080);
  server.listen((request) async {
    final key = request.headers.value('Idempotency-Key')!;
    print(keys.add(key) ? 'new, booked' : 'known');
    print('payments: ${keys.length}');
    await Future<void>.delayed(const Duration(seconds: 5));
    await request.response.close();
  });
}
```
2. Save the app. It writes the key to a file before it sends, and deletes it after the answer:
``` pay.dart
import 'dart:io';

Future<void> main() async {
  final file = File('key.txt');
  if (!file.existsSync()) {
    file.writeAsStringSync('${DateTime.now()}');
  }
  final key = file.readAsStringSync();
  final r = await HttpClient().post('127.0.0.1', 8080, '/');
  r.headers.set('Idempotency-Key', key);
  await r.close();
  file.deleteSync();
  print('paid');
}
```
3. Start `dart run server.dart` in one terminal and `dart run pay.dart` in the other. As soon as the server prints "new, booked", press Ctrl+C in the app's terminal. You've killed the app before the answer came.
4. Run `pay.dart` again and let it finish. The server says "known" and still "payments: 1". After "paid", the program may need some seconds to end, because Dart keeps the connection open for a while.
5. Now break it. Replace the `if` block and the line after it with `final key = '${DateTime.now()}';`, delete the line with `deleteSync`, restart the server, and repeat steps 3 and 4. The server counts two payments for one intention.
q: The user sees "waiting" and starts the same payment again by hand. Is that a retry?
a: To the app it's a new intention with a new key, so the server would accept both. A key can only protect against the app's own repetitions. It can't know what the person had in mind. Only the screen can prevent this one: show the waiting payment clearly, and ask "again?" when amount and recipient are the same.
got: You can kill the app at any moment of a payment, and it still happens exactly once.
ref: Designing robust APIs with idempotency (Stripe) | https://stripe.com/blog/idempotency
ref: Timeouts, retries and backoff with jitter (Amazon) | https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/
ref: HTTP semantics: idempotent methods, RFC 9110 | https://www.rfc-editor.org/rfc/rfc9110.html#name-idempotent-methods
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
part: Why your server can't call a phone
A server has a fixed address, and it's always awake. A phone has neither. Its address changes with every network, and mobile networks don't let strangers open a connection to it. Your app usually isn't running either, because the system suspended it or ended it long ago.
You could keep your own connection open all day. Then every app would do that, and the radio would never sleep. So the system vendors built one shared line. Each phone keeps **one** connection to its vendor, and all apps use it. Apple's service is called **APNs**, Google's is **FCM**. FCM can also serve iPhones, but it hands those messages to APNs, because Apple owns the line to its phones.
To be reachable, your app asks the system for a **token**. That's a long text that means "this app on this phone". Your app sends it to your server. From then on, your server says to Apple or Google: "please give this to that token".
film: One line for all apps
S icon:server 1,6 24x36 Your server
G icon:globe 34,6 28x36 Apple or Google
P box 70,4 28x92 Phone
a chip 72,20 24x18 wallet app
b chip 72,46 24x18 chat app
c chip 72,72 24x18 news app
~l fill 62,24 8x5
~m chip 1,58 28x18 for T1: look!
> S hot; P dim; a dim; b dim; c dim :: Your server has news for one person. The phone sleeps, and none of these apps is running.
> S plain; G hot; l show good :: The phone keeps one connection open, to its vendor. All apps share it, so the radio can rest.
> G plain; m show :: Your server writes to the token T1. That's the address of the wallet on this phone.
> m 34,58 hot "waiting for T1"; l hide; P bad "Phone is off" :: The phone is out of reach, so the message waits here. A newer one may replace it, or it may expire.
> P plain "Phone"; l show good; m hide; a hot :: The phone comes back. The message arrives, and the system wakes your app for a moment.
> a good "what's new?"; S hot :: The app asks your own server what changed. The push was only the knock on the door.
part: Late, twice or never
Apple and Google promise to **try**. Here's what can happen on the way:
- **The phone is off.** FCM keeps a message for up to 28 days, and 28 days is also the default. APNs keeps one for 30 days or less, and it stores only **one** per app. If you sent five, usually the last one arrives.
- **The phone sleeps.** Android delays messages of normal priority while the phone is in its deep sleep, called Doze.
- **The person said no.** iPhones ask before an app may show anything, and so does Android from version 13 on.
- **The person closed your app.** If they swipe it away on an iPhone, silent pushes stop until they open it again. On Android, the same happens after "Force stop" in the settings.
- **The order changes.** FCM doesn't guarantee it for normal messages.
- **It comes twice.** Your own server may repeat a send after a timeout, just like your app does with a payment.
You can choose what happens when several messages wait. Give them the same **collapse key** (`collapse_key` in FCM, `apns-collapse-id` for APNs) and a newer one replaces the older one. That's right for "something changed" and wrong for chat messages, where every one counts.
quiz: You send five pushes to an iPhone that's switched off. What arrives when it's back on?
- All five, in order :: Apple stores only one per app.
* Usually only the last one :: That's one reason why a push must never carry the only copy of anything.
- Nothing, because the phone was off :: Apple keeps one message for a while, for 30 days or less.
part: Say "look", not "it's 450"
It's tempting to put the new balance into the push. It saves a request, and it works on your desk. Then two pushes travel at the same time, and the older one arrives last.
A push that carries a **value** needs perfect order, and you don't have that. A push that says only "something changed" doesn't. However late or often it comes, the app asks your server and gets the current value.
There are two more reasons. There's room for only 4 KB. And whatever you show may lie on a table, on a locked screen, for others to read. "You received a payment" is fine there. The amount and the sender can wait until the phone is unlocked.
film: The older one wins
S box 2,4 30x92 Your server
s chip 4,30 26x18 balance 500
P box 68,4 30x92 Phone
p chip 70,30 26x18 shows 500
~x chip 36,22 28x18 push: 450
~y chip 36,62 28x18 push: 380
> s hot :: The server and the phone agree: 500.
> s "balance 450"; x show :: A payment goes out. The server sends a push with the new balance in it.
> s "balance 380"; x plain; y show :: A second payment follows, and a second push.
> s plain; y hide; p good "shows 380" :: The second push is quicker. The phone shows the right number, by luck.
> x hide; p bad "shows 450" :: Then the first one arrives. The app believes it, and the balance jumps back in time.
> s hot; x show plain 36,22 "something changed"; p good "shows 380" :: Now the push carries no number. The app asks the server each time it knocks, so the order doesn't matter.
quiz: A push says that money has arrived. How does the app get the new balance?
* It asks the server. :: However late or often the push comes, the app gets the current value.
- It reads the balance from the push. :: Two pushes can cross, and then the older number wins.
- It adds the amount from the push. :: A push can come twice or never, so the sum would be wrong.
part: Pushes that people don't see
There are two kinds. A **visible** push shows a notification, and the system can do that even if your app isn't running. A **silent** push wakes your app for a moment, so it can fetch something.
Silent ones look like a free way to run in the background, and the systems know that. Apple says not to send more than two or three per hour. It treats them as low priority and gives your app 30 seconds for the work. On Android, high priority is meant for messages that people get to see. If yours don't show anything, FCM may lower them to normal.
So use a visible push for what a person should know now. Use a silent one as a hint to refresh, and expect to lose some.
part: Addresses get old
A token belongs to one installation, and it can change: after restoring a backup, on a new phone, after a reinstall. So your app asks the system for its token at every start and sends it to your server.
Your server has work too. When Apple answers 410, or FCM answers 404 with `UNREGISTERED`, that address is dead, so delete it. And when someone logs out, remove the connection between the account and the token. Otherwise the next owner of the phone reads the old owner's notifications.
part: A worked example
Mina sends you 50 while your phone is in a drawer, switched off. Later she sends 20 more.
1. Your server books both payments. That's the truth, and it's done before any push goes out.
2. For each payment it sends a push to your token: "You received a payment", with the collapse key `balance`.
3. You switch the phone on in the evening. One push arrives, because the second replaced the first.
4. The system shows the text. You tap it, and the app opens the payment list.
5. The app asks your server: "what's new since my last payment?" It gets **both**, 50 and 20.
Now remove the push from the story, because you never allowed notifications. You open the app in the evening anyway, and step 5 is the same. Nothing is missing, you only learned it later. That's the test for every design with push.
part: Common mistakes
- **Counting on a push for something that must happen.** "The app logs out when the push comes" fails for everyone who doesn't get it. Let the server decide, and use the push to make it quicker.
- **Sending the token only once, after the installation.** Tokens change, and those people silently stop getting anything. Send it at every start.
- **Never deleting dead tokens.** The list grows, sending gets slower, and "90% delivered" stops meaning anything.
- **Asking for permission at the first start.** People who don't know your app yet say no. Ask when the use is obvious, for example after the first payment: "Tell you when it arrives?"
ai: It puts the new balance into the push and shows it. The pushes arrive in the wrong order, and the older balance wins.
do: See why the value doesn't belong in the push. This part needs only Dart.
1. Save this and run it five times with `dart run push.dart`. The list is shuffled, one push comes twice, and one never arrives:
``` push.dart
void main() {
  final balances = [500, 450, 430, 380, 300]; // in order
  final pushes = [...balances, 430]..shuffle(); // one twice
  pushes.removeLast(); // and one never arrives
  var a = 0, b = 0;
  for (final amount in pushes) {
    a = amount; // app A believes the push
    b = balances.last; // app B asks the server
    print('push: $amount, A shows $a, B shows $b');
  }
  print('truth: ${balances.last}, A: $a, B: $b');
}
```
2. Compare A and B with the truth in the last line. B is right every time. A is right only when the newest push happens to come last.
3. For the real thing you need a free Firebase project and an Android emulator with Google Play. Turn on airplane mode, send ten data messages to its token, and turn the network on. Count what arrives. Then do it again and give all ten the same `collapse_key`. Without the key you get up to ten, with it you get the last one.
4. Last check, on any phone: switch off notifications for your app in the system settings and use it for a day. Everything must still be correct, only later.
q: Payments are confirmed by push only. What's wrong?
a: Some people never get it. They said no to notifications, or their phone was off for too long. They see no confirmation, so they may pay again. The truth must be readable at any time: the app asks for the status when it opens. The push only makes it faster.
got: Your app is correct with every push switched off. It's only slower.
ref: Firebase: message types and limits | https://firebase.google.com/docs/cloud-messaging/customize-messages/set-message-type?hl=en
ref: Firebase: managing tokens | https://firebase.google.com/docs/cloud-messaging/manage-tokens?hl=en
ref: Apple: pushing background updates | https://developer.apple.com/documentation/usernotifications/pushing-background-updates-to-your-app
ref: Apple: sending notification requests to APNs | https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns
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
part: What one request really costs
A **round trip** is the time from sending something to getting the first reaction. On good Wi-Fi it's perhaps 20 ms. On a weak mobile network it can be several hundred.
A new connection needs several of them, one after the other, before your data moves at all. The phone asks for the server's address (DNS). It opens the connection (TCP). Then both sides agree on encryption (TLS 1.3 needs one round trip for that). Only then does your request go out, and its answer costs one more. With 200 ms per round trip, that's 800 ms before the first byte arrives. Over a connection that's still open, it's 200.
Notice what isn't in this sum: the size. A tiny answer over a new connection costs almost the same as a medium one. That's why **fewer** comes before **smaller**.
part: Fewer: don't ask for what you have
First, look at one screen and count its requests. Five small ones that wait for each other cost five round trips. One request that brings everything costs one. If the server's answers don't fit your screens, [[mbff|an API shaped for screens]] helps.
Second, reuse answers. HTTP has two tools for this:
- `Cache-Control: max-age=600` says: this answer is good for 10 minutes. During that time the app doesn't ask at all.
- An **ETag** is a short label for one version of the content, like a fingerprint. The phone stores it with the answer. Next time it sends the label back in the header `If-None-Match`. If nothing has changed, the server answers **304** without any content.
The first saves the whole request. The second still costs a round trip, but almost no bytes.
Your HTTP library must keep the answers for this to work. `URLSession` on iOS has a cache built in. OkHttp on Android has one that you switch on. Dart's own `HttpClient` keeps nothing, so there you store the answer and its label yourself.
film: Still the same?
P box 2,4 32x92 Phone
~s chip 4,24 28x18 saved list
~e chip 4,60 28x11 tag v7
S box 66,4 32x92 Server
l chip 68,24 28x18 list
t chip 68,60 28x11 tag v7
~b fill 36,20 28x50 120 KB
~q chip 36,76 28x18 new since v7?
~r fill 44,38 12x11 304
> S hot; b show :: The first time, the server sends the whole list: 120 KB. A short tag comes with it.
> S plain; b hide; s show; e show good :: The phone stores both, the list and its tag.
> e plain; q show hot :: An hour later the person opens the screen again. The phone asks: has it changed since v7?
> q hide; r show good :: "304, not changed." A few bytes instead of 120 KB. The phone shows its saved list.
> r hide; t hot "tag v8"; q show hot :: Then a payment arrives, so the list on the server gets a new tag. The phone asks the same question as before.
> q hide; b show; t plain; e good "tag v8" :: This time the full list comes, with the new tag. You pay the full price only when something has changed.
part: Smaller: pictures first
Sort your traffic by size, and pictures are nearly always at the top. A photo with 3,000 pixels per side in a circle of 48 points wastes almost all its bytes, and memory too. Ask the server for the size you show, multiplied by the screen's density. [[mimage|Pictures and what they really cost]] explains the numbers.
Text shrinks well when it's **compressed**. JSON repeats its field names in every row, and compression removes most of that. Dart, OkHttp and URLSession accept compressed answers without your help, but the server has to send them. Check it: the answer needs a header `Content-Encoding`, for example with `gzip`.
Only then think about removing fields. It helps, but compression has already done most of the work.
part: Later: use the time when the radio is awake
After a transfer, the mobile radio stays awake for a while, in case more is coming. Android's documentation gives an example for a typical 3G phone: a transfer of one second keeps the radio busy for 18. So three small requests, spread out, cost far more battery than three together.
Send things that nobody waits for along with something that has to go now. Statistics are the usual case. For large downloads, let the system choose the moment: WorkManager on Android can wait for Wi-Fi and a charger, and a background `URLSession` on iOS can be marked as "discretionary".
film: The price of the gaps
u text 2,4 60x11 Three requests, spread out
~a fill 3,22 28x11 awake 18 s
~b fill 35,22 28x11 awake 18 s
~c fill 67,22 28x11 awake 18 s
~v text 2,50 60x11 The same three, together
~d fill 3,68 31x11 awake 20 s
> a show hot :: The app sends one small request. The data is gone in a second, but a typical 3G radio stays awake for 18.
> a plain; b show hot :: Then the next one. The radio had just gone to sleep and has to wake up again.
> b plain; c show hot :: And a third. Three seconds of data have kept the radio awake for 54 seconds.
> c plain; v show; d show good :: Now the app collects them and sends all three at once. The radio is awake for 20 seconds.
> a bad; b bad; c bad :: The same bytes for less than half the battery. The gaps were the expensive part.
part: A worked example
Look at the bars beside this text. A wallet's home screen is loaded four times a day, and each load fetches 2,200 KB: 2,080 KB of pictures and 120 KB of JSON. That's 8,800 KB a day.
1. **Right size for pictures.** They shrink from 2,080 to 355 KB. One load is now 475 KB, and a day is 1,900.
2. **ETags.** The first load still costs 475. In the three others, only the payment list has changed, 50 KB, and all the other answers are a "304". Together with those small answers, that's 55 KB each. The day is 475 + 3 × 55 = 640.
3. **Fewer fields.** The payment list shrinks from 50 to 20 KB. That saves 30 KB per load, and the day is 520.
The order is the lesson. If you'd begun with the fields, you'd have changed the API and saved 120 of 8,800.
part: Common mistakes
- **Refreshing everything each time the app comes to the front.** People switch apps dozens of times a day. Ask only if the saved data is older than you accept for that screen.
- **Asking every 30 seconds whether there's news.** The radio never sleeps. Let a [[mpush|push]] tell you.
- **A new HTTP client for each request.** Each one opens a new connection and pays all round trips again. Create one and share it.
- **Measuring on office Wi-Fi.** There, round trips are nearly free, so the biggest cost is invisible. Measure with a slowed-down network.
ai: It switches to a binary format to save bytes, while the same screen loads two megabytes of pictures.
do: Watch a real server say "not changed", then look at your own app.
1. Load a page, throw the content away, and keep the tag. The last line prints the status, the bytes and the seconds:
``` In a terminal
curl -s -o /dev/null --etag-save tag.txt \
  -w '%{http_code} %{size_download} %{time_total}\n' \
  https://dart.dev/
```
You'll see `200` and roughly 100,000 bytes. Look into `tag.txt`: that's the label.
2. Ask again and send the label along. You get `304` and `0` bytes:
``` In a terminal
curl -s -o /dev/null --etag-compare tag.txt \
  -w '%{http_code} %{size_download} %{time_total}\n' \
  https://dart.dev/
```
3. Run the first command once more with `--compressed` added. The size drops to a fraction, for the same page.
4. Now your app. Open Flutter DevTools, choose the Network tab, and start recording. Use the app for one minute, then sort by size. For the ten largest, write down: was it needed, was it needed **now**, and was it needed in that size?
5. Do the same for requests that appear more than once. Each repetition is a candidate for an ETag or for `max-age`.
q: You have 100 ms of server time to save, or one fewer round trip on a slow mobile network. Which one?
a: The round trip, usually. On a bad network a single one can cost several hundred milliseconds. If it also needs a new connection, you save the round trips for that too, and the radio gets back to sleep earlier. The 100 ms on the server are the same for everyone, but the people with the worst network wait longest for round trips.
got: You know how many bytes and requests your app needs for a normal day.
ref: HTTP caching, RFC 9111 | https://www.rfc-editor.org/rfc/rfc9111.html
ref: Android: optimize network access | https://developer.android.com/develop/connectivity/network-ops/network-access-optimization?hl=en
ref: Flutter: the network view in DevTools | https://docs.flutter.dev/tools/devtools/network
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
part: Why asking again and again isn't enough
Normally the phone asks and the server answers. The server can't call the phone by itself, because the phone has no fixed address that others can reach. So how does a new chat message get to the screen?
The first idea is **polling**: ask every few seconds "anything new?". It's simple, and it's fine for a screen that may be ten seconds late. But most answers are "no", and each question costs data and battery.
The better idea is one connection that stays open. The phone starts it, and from then on the server can send whenever it has news.
part: Two kinds of open connection
- **Server-sent events** are one long answer to a normal web request. The server keeps adding lines. News goes one way, from server to phone.
- A **WebSocket** starts as a web request and then becomes a two-way line. Both sides may send at any time.
Take the first one if the phone only listens, such as for prices.
part: A dead connection looks like a quiet one
An open connection isn't a wire. It's an agreement between two computers to remember each other. If you walk out of Wi-Fi range, nobody tells the server. Both sides may believe for minutes that all is well.
So send a small **heartbeat**: a ping that the other side must answer with a pong. In Dart, one line does it for a WebSocket. If no pong comes back in time, the connection is closed and your code is told:
``` Dart
socket.pingInterval = const Duration(seconds: 30);
```
Then you connect again. Wait a little first, longer after each failure, and add a random part. Otherwise all phones return in the same second.
part: Filling the gap
A new connection brings only new events. What happened while you were away is missing, and nothing on the screen says so. So give every event a number. The phone remembers the last one it handled and says it when it connects. The server first sends what's missing, then continues live.
An event can also arrive twice. Then ignore everything up to the last number you handled.
film: The event that fell into the gap
P box 2,4 40x92 Phone
S box 58,4 40x92 Server
n chip 7,22 30x18 last seen 118
a chip 71,30 14x12 119
~b chip 71,50 14x12 120
> n hot :: Phone and server are connected. The phone has handled everything up to number 118.
> n plain; a 43,30 bad :: Event 119 leaves the server just as the phone loses Wi-Fi. It never arrives, and no error appears.
> a 71,30 dim; b show :: The server still keeps 119 in its list. Meanwhile 120 happens.
> n hot "I have up to 118" :: The phone connects again and says where it stopped.
> a 15,50 good; b 15,70 good; n plain "last seen 120" :: The server sends 119 first, then 120. The gap is closed because the events have numbers.
part: When the app is closed
A few seconds after your app leaves the screen, iOS usually suspends it: the code stands still and the connection dies. Android also limits apps in the background. Don't fight this. Close the connection yourself, let [[mpush|push]] announce what's important, and catch up when the person returns.
A push may be late or lost, so treat it as a hint that says "come and look", never as the data itself.
part: A worked example
A wallet shows incoming payments live. At 118 the person enters a lift.
1. Payments 119 and 120 arrive on the server.
2. The next ping gets no pong. The app closes the connection and shows "Connecting".
3. It tries after 1 second, then after 2 and 4, each with a random extra.
4. It connects with "last seen 118", gets 119 and 120, and stores each payment together with its number.
part: Common mistakes
- **No catch-up.** Everything works at your desk, and messages go missing on a train. Number the events and send the last number when you connect.
- **Trusting the word "connected".** It only means that nobody has noticed a problem yet. Use a heartbeat.
- **Reconnecting in a tight loop.** It empties the battery and attacks your own server. Wait longer each time.
- **Saving the number before the event.** If the app dies in between, the event is lost. Store both together.
ai: It opens a socket and listens. It leaves out the heartbeat, the reconnect, the gap and what happens in the background.
do: Build a counter that survives a broken line. You need only the Dart command, no phone.
1. Save this as `server.dart`. It counts every second and hangs up after ten:
``` Dart
import 'dart:async';
import 'dart:io';
void main() async {
  final start = DateTime.now();
  int n() => DateTime.now().difference(start).inSeconds;
  final srv = await HttpServer.bind('localhost', 8080);
  await for (final r in srv) {
    var last = int.parse(r.uri.queryParameters['last']!);
    final s = await WebSocketTransformer.upgrade(r);
    final t = Timer.periodic(Duration(seconds: 1), (_) {
      while (last < n()) s.add('${++last}');
    });
    Timer(Duration(seconds: 10), () { t.cancel(); s.close(); });
  }
}
```
2. Save this as `client.dart`:
``` Dart
import 'dart:io';
void main() async {
  var last = 0;
  while (true) {
    final s = await WebSocket.connect(
        'ws://localhost:8080/?last=$last');
    await for (final m in s) {
      last = int.parse(m);
      print(last);
    }
    print('line lost after $last');
    await Future.delayed(Duration(seconds: 4));
  }
}
```
3. Run `dart run server.dart`, and `dart run client.dart` in a second terminal. After each "line lost", the missing numbers come at once, then the count goes on live.
4. Break it: in the server, write `var last = n();`. Now numbers are missing after each pause, and no error tells you.
q: The socket says "connected", but nothing has arrived for two minutes. Is everything fine?
a: You can't tell. Silence can mean "no news" or "the line is dead", and both look the same from inside. After a network switch, neither side may have noticed. Send a small ping. If no answer comes, close the connection, open a new one and ask for everything after the last number you handled.
got: You can lose the network at any moment and never miss or double an event.
ref: Dart: WebSocket.pingInterval | https://api.dart.dev/dart-io/WebSocket/pingInterval.html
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
part: One screen, five questions
A company's server side is often split into **services**: one program for accounts, one for payments, one for offers. That suits their teams, but not a phone.
Your home screen wants a name, a balance, five payments and one offer. If the app asks each service, it sends many requests over a slow network. Sometimes one must wait for another, because you need the account number before you can ask for its payments. Each step adds a **round trip**, the time for a question to travel there and its answer to come back.
And each service sends everything it knows. You download sixty fields to show four.
part: A layer that belongs to the app
A **backend for frontend**, or BFF, is a small server program between the app and the services. The app asks one question: "home screen, please". The layer asks the services, at the same time where possible, and it does so inside the data centre, where a round trip is very short. Then it picks the fields the screen needs and sends one answer.
Three things follow from it:
- **Failures get a plan.** If offers are slow, the layer can answer without them. The balance still appears.
- **Services can change.** Only the layer has to follow, and you can update it today. Old apps notice nothing.
- **The app team owns it.** They know what the screen needs.
Keep it thin. Rules about money belong in the services. If the layer starts to decide who may pay, you have the same rule in two places. Every request must still be checked for who is asking.
part: When the server sends the screen
The next step is **server-driven UI**. The answer no longer says only "balance: 120". It says "show a balance card, then a banner, then a list". Each piece is a **block** with a type and its data. The app has a drawing for each type:
``` Dart
Widget? draw(Map<String, dynamic> b) =>
    switch (b['type']) {
      'balance' => BalanceCard(b),
      'payments' => PaymentList(b),
      _ => null, // unknown: skip and report
    };
```
Now you can reorder a screen or start a campaign without a release. The last line matters most. People keep old versions for years, and these will meet types that didn't exist when they were built.
film: An old app meets a new block
S box 58,4 40x92 Server
P box 2,4 40x92 Old app
a chip 64,22 28x12 balance
b chip 64,42 28x12 payments
~c chip 64,62 28x18 savings goal
> P hot :: This app was installed two years ago. It can draw two block types: balance and payments.
> P plain; a 8,22 good; b 8,42 good :: The server sends both. The app knows them and draws them.
> c show hot :: Today your team adds a third type. New app versions can draw it.
> c 8,62 bad "savings goal?" :: The old app gets it too. If it treats this as an error, the whole home screen is gone.
> c hide; a hot; b hot :: With the skip rule, it leaves out one block and draws the rest. That rule had to be there from the first version.
part: Where to draw the line
Every block type is a promise to all old apps. So let the server decide what changes often: order, texts, banners, which blocks appear. Let the app decide how a block looks and moves, and everything that must work without a network.
A payment form is a bad candidate. It has input, checks, errors and a keyboard. Describing all that in data means inventing a programming language.
part: A worked example
Say a round trip over the mobile network takes 200 ms, and one inside the data centre 2 ms. These are example numbers.
- **Directly:** the app gets the account (200 ms), then payments, offers and messages at the same time (200 ms more). That's 400 ms and four answers, 60 KB in total.
- **Through the layer:** one trip of 200 ms. Inside, two steps take 4 ms plus the work itself. One answer of 4 KB.
If offers hang, the layer waits 300 ms at most and answers without them.
part: Common mistakes
- **One layer for everybody.** App, website and partners all pull at it, and it becomes one more general service. Shape it for one kind of client.
- **Passing everything through.** Then you've added a stop and gained nothing. Trim.
- **No limit on waiting.** One slow service then stops the whole screen. Give each call a time limit and decide what happens after it.
- **Renaming a field.** Old apps still read the old name. Keep it, and add the new one.
ai: It designs a format that can describe any screen. That's a slow, untyped copy of the toolkit you already have.
do: Measure what your home screen costs today. Without a server, try the command on any public web address.
1. Write down every request the app sends when the home screen opens. The network page of Flutter DevTools lists them.
2. Measure each one. This prints the size in bytes and the time in seconds:
``` In a terminal
curl -s -o /dev/null \
  -w '%{size_download} %{time_total}\n' \
  https://example.com
```
3. Add up the bytes. For the time, add up only the requests that wait for each other.
4. Write by hand the one answer that the screen would like, with only the fields it shows. Save it as `home.json` and look at its size with `wc -c home.json`.
5. Compare both sizes. The difference is what people download and never see.
q: The server sends a block type that an old app doesn't know. What should the app do?
a: Leave the block out, draw the rest and send a report, so you know how many people see less. An error would take the whole screen away for the sake of one card. The rule must be in the very first version, because you can't change apps that are already installed.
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
