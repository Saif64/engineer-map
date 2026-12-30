== mtest | 5 | Tests that earn their time
what: A test is worth something if it **fails when users would be hurt**, and only then. So start from what must never happen, and then choose the cheapest place to check it.
- **Rules** (limits, totals, dates): fast tests without a phone. Have hundreds.
- **Pieces working together** (database, outbox, screen states): fewer, with a fake server.
- **Whole journeys** on a device (log in, pay): a handful, for what would cost you your sleep.
A high coverage number proves that lines ran, not that anything was checked.
know: You've seen a suite where every change breaks 40 tests and no real bug was ever caught. Those tests check how the code is written, not what it does.
part: A test is an alarm
A good smoke alarm rings when there's a fire and stays quiet when you make toast. A test can go wrong in the same two ways:
- **A false alarm.** You tidy up some code, the app still works, and 40 tests turn red. After a while nobody dares to tidy up.
- **Silence during a fire.** The Pay button is broken and every test is green.
Both usually have the same cause. The test looks at **how** the code is written instead of **what** it does. Here are two tests for the same payment of 100 from a balance of 1,000:
``` Dart: looks at the inside
verify(() => storage.save(any())).called(1);
```
``` Dart: looks at the result
expect(await wallet.balance(), 900);
```
The first line asks: "did the code call `save` exactly once?" If you later save in two smaller steps, it turns red, although no user is hurt. If the code saves the wrong amount, it stays green. The second line asks what the user would ask: "I had 1,000 and sent 100. Do I have 900?"
So check **behaviour**: what goes in, what comes out, what the screen shows, what is stored and what is sent.
quiz: You test a payment of 100 from a balance of 1,000. What do you check?
* That the balance is 900 :: That's what the user would ask. It holds however the code is written.
- That `save` was called once :: If the code saves the wrong amount, this test stays green.
- That no error appeared :: A wrong amount doesn't have to cause an error.
part: Start with what must never happen
Don't start with a list of your classes. Start with a list of things that would hurt. For a wallet:
- A payment is sent twice.
- Someone passes the daily limit.
- A failed payment looks finished.
- After logout, the next person sees the old balance.
- The amount on the screen isn't the amount that is sent.
Turn each one around and you get a sentence that must **always** be true, such as "a payment is sent once, whatever fails". That's called an **invariant**. Every invariant deserves at least one test.
This also tells you what to leave out. "The settings page has four rows" hurts nobody when it's false.
part: The cheapest place that can still catch it
Tests come in three sizes. The names differ, the idea is the same everywhere.
- **Small.** One function or class, on your computer, without a phone. It takes milliseconds, and a red one points at a few lines. Flutter calls it a unit test, Android a local test.
- **Medium.** Several real pieces together, such as a screen, its state and the database. The server is replaced by a [[mfake|fake]]. In Flutter, a **widget test** does this: it builds a screen and taps it, still without a phone.
- **Big.** The whole app on a phone or an **emulator**, a phone simulated on your computer. The test taps like a user. Flutter calls it an integration test, Android an instrumented UI test, Xcode a UI test.
A big test is closest to real life. It's also slow, and it can fail for reasons that aren't your change: a slow network, a system dialog, a full disk. So Google and Apple both recommend the same shape, the **test pyramid**: many small tests, fewer medium ones, few big ones.
The rule for a single test: put it at the **lowest level that can still catch the bug**. A limit is arithmetic, so small is enough. "The payment survives a restart" needs a real database, so medium. "The browser login leads back into the app" needs a real system, so big.
film: Three nets, three bugs
A fill 2,25 96x10 small tests: rules
B fill 2,57 96x10 medium tests: pieces together
C fill 2,89 96x10 big tests: the whole app
a chip 2,1 30x21 limit off by one
b chip 35,1 30x21 payment lost
c chip 68,1 30x21 login stuck
> :: Three bugs fall towards your users. Three nets hang below them. The top one is the fastest.
> a 2,3 hot; A good :: The wrong limit is pure arithmetic. A small test catches it after a few milliseconds and points at the line.
> a good; A plain; b 35,36 hot; B good :: The missing payment slips through. Each function is right, but together they forget to store it. A medium test sees that.
> b good; B plain; c 68,68 hot; C good :: The broken login only shows with a real browser on a real system. Only the big net catches it.
> A hide; B hide; a 2,68 bad; b 35,68 bad; c bad; C plain :: Now take the upper nets away. Everything lands in the slowest one. The test is red, and any of three things could be the reason.
part: Coverage counts lines, not checks
**Coverage** is the share of your code that ran while the tests were running. A low number tells you something true: nobody has ever tried these lines. A high number tells you much less, because a line that ran wasn't necessarily checked. A test without a single `expect` can reach 100%.
There's a direct way to ask "would this test notice?". **Break the code on purpose.** Change `>` to `>=`. Remove the line that saves. Return an empty list. Then run the tests. If they stay green, you've found a hole. This is called **mutation testing**. There are tools for it, but for your ten most important rules you can do it by hand.
film: All lines ran, nothing was checked
C box 2,2 58x62 Your code
a fill 6,16 50x12 add the amounts
b fill 6,31 50x12 compare: >
c fill 6,46 50x12 refuse or allow
T icon:circle-check 66,14 32x36 test
V box 2,68 96x30 Coverage
v fill 6,82 4x12
> T hot; a hot; v 30x12 "33%" :: A test calls your code. The first line runs, so it counts as covered.
> a plain; b hot; v 58x12 "67%" :: The second line runs too.
> b plain; c hot; v 88x12 good "100%" :: Every line ran. The report says 100%.
> c plain; T plain; b bad "compare: >=" :: Now someone makes a mistake. The limit stops people one step too early.
> T good "still green" :: The test runs again and stays green. It calls the code, but it never looks at the answer.
> T bad "red, at last" :: Add one line that checks the answer. Coverage is the same 100%, and now the mistake can't hide.
quiz: How do you find out whether your tests would notice a mistake?
- Look at the coverage :: It only knows which lines ran, not what was checked.
- Run them more often :: The same tests miss the same mistake every time.
* Break the code on purpose :: If everything stays green, you've found a hole.
part: A worked example
A wallet has a daily limit of 50,000. Someone has already sent 49,900 today. How much more may they send? Exactly 100.
``` lib/daily_limit.dart
bool overLimit(int sentToday, int amount, {int limit = 50000}) {
  return sentToday + amount > limit;
}
```
Bugs like to live at the **edge**, where the answer flips. So you don't test with 10 and 90,000. You test the last allowed value and the first forbidden one:
``` test/daily_limit_test.dart
test('stops one step over the limit', () {
  expect(overLimit(49900, 100), isFalse);
  expect(overLimit(49900, 101), isTrue);
});
```
The first `expect` fails if someone writes `>=`. The second fails if someone raises the limit or forgets what was sent before. Two lines guard the whole rule, and they run on every save.
Now the other sentences from the list, each at its cheapest level:
- **Sent once, whatever fails:** medium. A real outbox and a fake server that loses the answer.
- **Failed never looks finished:** medium. Build the screen with a failed payment and look for the word "failed".
- **Nothing is left after logout:** medium. Log in as someone else and look for the old balance.
- **Screen and server see the same amount:** medium. Type 1,250.50 and read what the fake server got.
- **The whole journey works:** one big test. Log in, pay, lose the network, come back.
A handful of tests like these protects more than 200 that repeat the code.
part: Common mistakes
- **One test per method.** The tests then have the shape of the code, so each change to the code breaks them. Write one test per promise that the app makes, and name it like a sentence.
- **Everything on a device.** It feels real, so the suite grows to an hour, fails now and then, and people stop looking. Move each check down as far as it can go.
- **A test you've never seen red.** You don't know whether it can fail at all. Break the code once, see it fail, and read the message. Would a colleague understand it?
- **Coverage as a goal.** Ask for 80% and you'll get 80%, partly from tests that check nothing. Use the report the other way round: look at the lines that **never** ran, and ask whether they could hurt someone.
ai: It writes twenty tests that repeat the code in other words. Break the code on purpose. If they stay green, delete them.
do: See a test do its job, and see one that only pretends. You need Flutter, but no phone.
1. Make an empty project:
``` In a terminal
flutter create wallet
cd wallet
rm test/widget_test.dart
```
2. Create the two files from the worked example. The test file needs two imports at the top and a `main` around the test:
``` test/daily_limit_test.dart
import 'package:flutter_test/flutter_test.dart';
import 'package:wallet/daily_limit.dart';

void main() {
  // the test from above goes here
}
```
3. Run `flutter test`. You should see `All tests passed!`.
4. Break the rule: change `>` to `>=` and run it again. You'll see this, together with the line number:
``` What you should see
Expected: false
  Actual: <true>
```
5. Keep the bug. Replace both `expect(...)` lines with a plain `overLimit(49900, 100);` and run `flutter test --coverage`. The test is green, and in `coverage/lcov.info` every line of the file counts as covered (`LF:2` lines found, `LH:2` lines hit). The bug is still there.
6. Put the checks and the `>` back. Then write down five things that your own app must never do, and the cheapest level for each.
q: You have time for one device test. Which one? And how do you find out whether your 300 small tests are any good?
a: Take the path that earns money or trust and crosses the most borders. In the wallet: log in, pay, lose the network, come back, and see it sent once. Only a device has the real system, the real database and the real start of the app together. Everything else can be tested lower down, where it's faster and a red test points at a line.
For the 300 small ones, break an important rule on purpose. One of them should turn red. The coverage report can't tell you this, because it only knows which lines ran.
got: You can delete a test and explain why nobody will miss it.
ref: Android: fundamentals of testing | https://developer.android.com/training/testing/fundamentals?hl=en
ref: Flutter: testing overview | https://docs.flutter.dev/testing/overview
ref: Apple: testing in Xcode | https://developer.apple.com/documentation/xcode/testing
ref: The practical test pyramid (Martin Fowler's site) | https://martinfowler.com/articles/practical-test-pyramid.html
bars: Time for one test, in an example project | ms | log
A rule, without a phone | 5 | 5 ms: run all of them on every save
A screen with a fake server | 200 | 0.2 s: run them on every push
A journey on an emulator | 40000 | 40 s: run the important ones before a merge
The same on 20 real phones | 800000 | 13 minutes in total: run it every night

== mfake | 5 | Testing without the world
what: Tests fail for no reason when they touch the **real world**: a real clock, a real network, real randomness, real waiting. Replace each with something you control.
A **fake** is a small working version, such as a server in memory that can be told "answer in ten seconds" or "lose the next reply". A **mock** only checks that you called something. Fakes survive a rewrite. Mocks often don't.
Never `sleep` in a test. Move a fake clock forward and look.
A **flaky** test is worse than none, because it teaches the team to ignore red.
know: A test that passes at your desk and fails at midnight, or in another time zone, has a real clock in it.
part: Same code, different answer
You run a test and it's green. You change nothing, run it again, and it's red. A test like that is called **flaky**. The code didn't change, so something else did, something that the test reads without saying so.
There are five usual suspects:
- **The clock.** "The offer is still valid" is true today and false next month. A day can have 23 or 25 hours when a country changes its clocks.
- **Waiting.** The test sleeps for two seconds and hopes that the work is done. On a busy machine it isn't.
- **The network.** The test server is slow, or someone deployed to it.
- **Randomness.** A random id or a shuffled list, different on each run.
- **Leftovers.** Test A writes to a database, and test B only works after test A. In another order, both fail.
The settings of the machine belong here too: its time zone, its language, its fonts.
One flaky test seems harmless. Now take 300 tests, and let each fail by accident once in 1,000 runs. The chance that **all** of them pass is 0.999 multiplied by itself 300 times. That's about 74%. So one run in four is red, and nobody broke anything. After a few weeks people press "run again" without reading. Then a real bug comes, and they press "run again" too.
part: Hand the world in from outside
The fix is always the same. Code shouldn't **fetch** the time, the network or a random number by itself. It should **get** them from outside. Then the app hands in the real thing, and the test hands in one that it controls. That's the idea behind [[mdi|handing things in]].
``` Dart: hidden clock
bool isActive() => DateTime.now().isBefore(end);
```
``` Dart: clock from outside
bool isActiveAt(DateTime now) => now.isBefore(end);
```
The first version has a hidden input, so a test can't choose the time. For the second, a test can ask about any moment: one second before the end, one second after, and the night when the clocks change.
Sometimes the time is needed deep inside your code. Then use a **clock object** instead of a parameter. In Dart, the `clock` package gives you `clock.now()`, and a test can replace the clock. Kotlin and Swift have clock types for the same purpose.
part: Fake, stub or mock
Whatever you hand in instead of the real thing is called a **test double**, like the person who replaces an actor in a dangerous scene. Three kinds matter:
- A **stub** gives a fixed answer: "the balance is 900", always.
- A **mock** writes down who called it, and the test checks that list: "`pay` was called once, with these values".
- A **fake** really works, only smaller. A fake server keeps payments in a map in memory. Send one, ask for the list, and it's there.
Mocks tie your test to the way the code works today. Call two methods instead of one, and the test breaks although the result is the same. A fake doesn't care **how** you talk to it. The test looks at the end result. That's why Android's own testing guide prefers fakes.
The best thing about a fake server is that it can behave **badly on command**. You can't ask a real server to lose exactly the next answer.
quiz: You rewrite some code, and the result stays the same. Which test may break anyway?
- One that runs against a fake server :: It looks at the end result and doesn't care how you got there.
* One that checks which calls were made :: That's a mock. It ties the test to the way the code works today.
- One with a fixed answer :: A stub only answers. It doesn't count your calls.
part: Move the clock, don't wait
Say your app tries again after 10 seconds and gives up after 30. A test with real waiting needs 30 seconds. A shorter sleep makes it fail on slow days.
A fake clock turns this around. Timers don't run by themselves. They're kept in a list, and the test says "now it's 10 seconds later". Everything that was due runs at once, in the right order.
In Dart this is `fakeAsync` with `elapse`. Flutter's widget tests use it already: `tester.pump(Duration(seconds: 10))` moves their clock. In Kotlin, `runTest` skips delays in the same way. On iOS, you hand in a clock of your own.
film: Thirty seconds in no time
F box 2,2 96x36 Time on the fake clock
n fill 6,20 12x12 0 s
a chip 4,44 44x21 retry at 10 s
b chip 52,44 44x21 give up at 30 s
R box 2,70 96x28 Time you really wait
r fill 6,84 3x10
> :: Your code has planned two things. Both are in a list, and they wait for the fake clock.
> n 34x12 hot "10 s" :: The test says: move forward 10 seconds. Nobody waits. Only the number changes.
> a hot "retrying" :: The retry was due, so it runs right now. The test looks: was the payment sent again?
> a good "retried"; n 88x12 "30 s"; b hot "giving up" :: Another 20 seconds forward. The second timer is due, and the app gives up.
> b good "gave up"; n plain; r good :: Thirty seconds of behaviour are tested, and you've waited a few milliseconds.
> r 88x10 bad "30 s, every time" :: With a real sleep, you'd wait all of it on each run. And on a slow machine, even that might not be enough.
quiz: Your app gives up after 30 seconds. How do you test that?
- Wait for 30 seconds :: It works, but a hundred such tests take most of an hour.
- Sleep for a shorter time and hope :: On a slow day, that test turns red for no reason.
* Move a fake clock forward :: Everything that was due runs at once, in the right order.
part: A worked example
Here's the most dangerous moment of a wallet: the payment arrives, but the answer gets lost. The app doesn't know, so it [[mretry|tries again]]. Is the money sent twice? First the fake server:
``` Dart: the fake server
class FakeServer implements PayApi {
  final payments = <String, int>{};
  int calls = 0;
  bool loseNextAnswer = false;

  Future<void> pay(String id, int amount) async {
    calls++;
    payments[id] = amount; // it arrived
    if (loseNextAnswer) {
      loseNextAnswer = false;
      throw TimeoutException('no answer');
    }
  }
}
```
It keeps each payment under its id, like the real server does. With the switch on, it stores the payment and then stays silent. That's exactly what a tunnel does. Now the test:
``` Dart: the test
test('a lost answer never pays twice', () {
  fakeAsync((async) {
    final server = FakeServer()..loseNextAnswer = true;
    Outbox(server).send('p1', 100);
    async.elapse(const Duration(seconds: 10));
    expect(server.calls, 2);
    expect(server.payments, {'p1': 100});
  });
});
```
The app sends payment `p1`. The answer is lost. The test moves the clock to the retry. The server was called **twice** and has **one** payment. If someone later creates a new id for each try, the map has two entries and the test turns red.
film: The server that fails on command
A box 2,2 44x58 Your app
S box 54,2 44x58 Fake server
p chip 8,18 32x21 pay 100
~s fill 60,46 32x11 p1: 100
W box 2,64 96x34 Switches
a fill 6,80 20x12 slow
l fill 28,80 20x12 lost
e fill 50,80 20x12 error
o fill 72,80 20x12 old
> l hot :: The test turns on one switch: lose the next answer.
> p 60,18 hot; s show good :: The payment arrives, and the fake server stores it under its id, p1.
> p 8,18 bad "no answer"; l plain :: The answer never comes back. Your app can't know that the payment arrived.
> p 60,18 hot "pay 100" :: The test moves the clock 10 seconds. The app sends the same payment with the same id.
> p 8,18 good "done"; s good :: The server already knows p1. This time the answer arrives. Two calls, one payment.
part: Common mistakes
- **Mocking everything.** If the database, the server and the state are all mocks, your test proves that the mocks do what you told them. Use real pieces, and replace only what's outside your app.
- **A longer sleep.** Changing two seconds to five makes a flaky test rarer and slower. Wait for the **event**, or move a fake clock.
- **Sharing a fake between tests.** One test leaves data in it, and the next one finds it. Create new objects for each test.
- **A fake that's too nice.** If it accepts everything, your test is green and the real server says no. Run the same small set of checks against the fake and a test server now and then.
- **"Run again until it's green."** You've thrown away the only hint. First collect it: which test, what order, what time, which machine.
ai: It mocks everything, including the thing under test. The test then proves that the mocks work.
do: Build the example, then break it in two ways. You need Flutter and an empty project (`flutter create wallet`), but no phone.
1. Add the package with `flutter pub add dev:fake_async`.
2. Put the app's side into `lib/outbox.dart`:
``` lib/outbox.dart
import 'dart:async';

abstract class PayApi {
  Future<void> pay(String id, int amount);
}

class Outbox {
  Outbox(this.api);
  final PayApi api;
```
``` lib/outbox.dart, second half
  Future<void> send(String id, int amount) async {
    while (true) {
      try {
        return await api.pay(id, amount);
      } on TimeoutException {
        await Future.delayed(const Duration(seconds: 10));
      }
    }
  }
}
```
3. Put the fake server and the test from above into `test/outbox_test.dart`, with the test inside `void main() { }`. Import `dart:async`, `fake_async`, `flutter_test` and your outbox. Run `flutter test`. It passes at once, although the app "waited" 10 seconds.
4. Break it: send `'$id-${DateTime.now().microsecond}'` instead of `id`. The test should now report two payments. That's a customer who paid twice.
5. See a clock problem without any app. Print `DateTime(2026, 3, 7, 12).add(const Duration(days: 1))` in a test and run it with another time zone:
``` In a terminal
TZ=America/New_York flutter test
```
It prints 13:00, not 12:00, because that day has only 23 hours there.
6. Run your own tests in random order, a few times: `flutter test --test-randomize-ordering-seed=random`. Whatever fails now has leftovers.
q: A test fails once in 50 runs. Do you run it again until it's green?
a: No. Once in 50 is information: something depends on order, time or waiting, because the code itself is the same each time. Make it fail **often**: run it 500 times in a loop, in random order, on a busy machine. Then go through the suspects: which clock, which wait, which leftover does it read? Sometimes the bug isn't in the test. If two answers can arrive in either order, your users see that too, once in 50 times. If you can't fix it today, take the test out of the main run and write down who repairs it.
got: Your test suite runs in any order, at any hour, without a network, and gives the same answer.
ref: Android: test doubles | https://developer.android.com/training/testing/fundamentals/test-doubles?hl=en
ref: Dart: the fake_async package | https://pub.dev/packages/fake_async
ref: Eradicating non-determinism in tests (Martin Fowler) | https://martinfowler.com/articles/nonDeterminism.html
spot: This test fails about one day a year. Which line is to blame?
test('offer ends after 24 hours', () {
!  final offer = Offer(start: DateTime.now());
  expect(offer.isActiveAt(offer.start.addDays(0)), isTrue);
  expect(offer.isActiveAt(offer.start.addDays(1)), isFalse);
});
=> The real clock makes this a different test on each run. On the night when clocks change, a day has 23 or 25 hours. Use a fixed date, and add a second test for exactly that night.

== mdevice | 5 | Ten thousand different phones
what: Your app runs on phones you've never held: other sizes, other makers, old systems, little memory, a full disk, the largest text, a cracked screen.
You can't test all of them, so choose by **risk**: one cheap and slow, one with the oldest system you support, one of the maker most of your users have, one big or folding, one iPhone with a small screen.
Your own numbers tell you which. The phone in your pocket is the **least** useful one, because it's too good.
know: "I can't reproduce it" usually means "my phone is newer than theirs".
part: Your phone is the exception
Developers like good phones. Yours is probably fast, half empty, up to date, and it's on good Wi-Fi all day. You also know exactly where to tap. So your daily test is the easiest test your app will ever get.
Many of your users live at the other end. Their phone was cheap when it was new, and it's old now. The disk is almost full, the battery is weak, and the text is set to large. Nothing is wrong with these people or their phones. For them, your app is simply slower and tighter than you've ever seen it.
There are thousands of phone models, and nobody can test them all. The good news is that you don't need to. Most problems come from a few **differences**, and a handful of well-chosen phones covers them.
part: What really differs
- **Room on the screen.** Android measures it in **dp**, iOS in points: units that have about the same size on every screen, however many pixels it has. Small phones are about 320 to 360 dp wide, large ones above 400. The text size that the user chose takes room away too.
- **Speed and memory.** A cheap processor can need several times as long for the same work. With little memory, the system ends your app in the background more often, as in [[mdeath|process death]].
- **The system version.** An old one lacks features. A new one has new rules.
- **The maker.** Android makers change the system. Some stop background work much earlier than plain Android does, so your sync or alarm never runs.
- **The state of the phone.** A full disk, a hot processor that slows itself down, battery saver, a clock that's wrong. The same phone can behave like two different ones on one day.
- **Parts.** No fingerprint sensor, a weak camera, no Google services.
Write "which difference does it stand for?" next to each test phone. If two phones stand for the same thing, you can drop one.
part: Choose by risk
**Risk** is how likely something is, multiplied by how much it hurts. A group with few users can still be the riskiest one, because everything goes wrong there. That's why a list of the most popular phones isn't enough. Put a second list beside it: where do the crashes, the slow starts and the unfinished payments happen?
Both lists are in your store console and in your crash reports. They're about **your** users. A statistic about the whole world, or about another country, can be far off.
film: Where the people are, and where it hurts
t text 2,0 96x10 Share of the users
a fill 2,48 21x24 20%
b fill 27,12 21x60 51%
c fill 52,43 21x29 25%
d fill 77,62 21x10 4%
e text 2,75 21x18 new, fast
f text 27,75 21x18 middle
g text 52,75 21x18 cheap, full
h text 77,75 21x18 old system
> :: Four groups of phones use this example app. Half of all people have one from the middle.
> a hot :: You test on your own phone. It's new and fast, like the one of every fifth user.
> a plain 2,62 21x10 "4%"; b 27,46 21x26 "22%"; c 52,24 21x48 "41%"; d 77,33 21x39 "33%"; t "Share of the crashes" :: Now look at the crashes instead. The picture turns around.
> d bad :: Only 4% of the people have the old system, but a third of all crashes happen to them.
> a dim; e dim; c hot; d hot; b good :: So test on the cheap, full phone and on the old system first. Then take one from the middle. Your own phone comes last.
quiz: Few of your users have an old phone, but most crashes happen there. Do you test on one?
- No, there are too few of them :: Few users can still be the biggest risk.
* Yes :: Risk is how likely something is, multiplied by how much it hurts.
- Only if it's on the list of popular phones :: That list isn't enough. Look also at where the crashes happen.
part: Layouts: ask for the room, not for the model
You can't write one layout per phone. Ask a different question: **how much room do I have right now?** That number changes on the same phone too. People turn it, unfold it, split the screen between two apps, or choose larger text.
So a layout needs rules instead of positions: "side by side if there's room, otherwise below each other", and "text may take as many lines as it needs". Locking the app to portrait doesn't solve it. For apps that target Android 16 or newer, the system ignores that lock on large screens.
film: One row of buttons, four screens
S box 4,6 72x60 Your phone
a fill 8,26 30x12 Cancel
b fill 40,26 32x12 Send money
t text 4,74 92x12 room for both
> :: Your phone is wide and its text has the normal size. The two buttons sit side by side.
> S 46x60 "A small phone"; b 54,26 bad "cut off"; t "not enough room" :: A small phone has less room. The second button is pushed off the screen. This person can't send money.
> S 72x60 "Large text"; a 64x18 "Cancel"; b 78,26 20x18 bad; t "your phone again" :: Back to your phone, but with the largest text. The letters need the room now, and the button is gone again.
> S 46x60 "A small phone"; a 8,24 38x12; b 8,42 38x12 good "Send money"; t "a rule instead of a position" :: The fix is a rule: if there isn't enough room, put them below each other.
> S 92x60 "Unfolded"; a 8,26 40x12; b 52,26 40x12 good; t "same rule, more room" :: On a wide screen the same rule puts them side by side. Nobody had to know the phone's name.
part: What an emulator can and can't tell you
An **emulator** (Android) or **simulator** (iOS) is great for everything about **room**: sizes, text, dark colours, languages, system versions. It's quick and free, and you can run one for each version you support.
It can't tell you how fast your app is, because it uses the processor of your computer. It doesn't get hot like a phone. It has none of the changes that a maker made, and no real camera or real finger.
For those you need real phones. Buy two or three used ones. For the rest there are **device farms**: rooms full of real phones that you rent over the internet. Your test runs on twenty of them, and you get pictures and logs back.
quiz: What can't an emulator tell you?
- Whether the text fits on a small screen :: Everything about room is what it's best at.
- How the app looks in dark colours :: You can see that there quickly and for free.
* How fast your app is on a cheap phone :: It uses the processor of your computer.
part: A worked example
A wallet has 100,000 users and money for five test phones. These are example numbers, read from its own reports:
- 51% use a mid-range Android phone, most of them from one maker.
- 25% have a cheap Android phone with 3 GB of memory. 41% of the crashes happen there.
- 4% are on the oldest system the app supports. They have 33% of the crashes.
- 20% have a new, fast phone. Half of those are iPhones.
How bad is the old system for one person? The 4% have 33% of the crashes, and the other 96% share the remaining 67%. Per person that's 33 / 4 = 8.3 against 67 / 96 = 0.7. Someone on the old system crashes about **twelve times** as often.
The choice: the cheap 3 GB phone, kept almost full. One phone with the oldest system. The most common mid-range phone, with that maker's battery rules. One small iPhone, set to large text. One folding phone, because only it changes its size while the app is open. The new top model isn't on the list. Everyone on the team has one anyway.
Every release goes through the main journey on these five by hand: log in, pay, look at the receipt. Automatic tests cover the sizes in between.
part: Common mistakes
- **Testing on what the team owns.** Then all your test phones stand for the same thing: people with good phones. Look at the numbers of your users.
- **Asking for the model.** Code like "if this is a tablet" breaks with the next folding phone. Ask for the width of your window.
- **Measuring speed on an emulator.** You'll measure your laptop. Use a real, cheap phone and a release build.
- **A fresh, empty test phone.** Real phones are full. Fill the disk, install thirty apps, turn on battery saver, and try again.
- **Quietly dropping an old system.** Those phones keep the last version they got, and it keeps calling your server. See [[mcompat|old versions never die]].
ai: It lays out a screen for the one size in the picture. Ask for the smallest width with the largest text.
do: Turn one emulator into a small phone with huge text. If more than one device is connected, add `-s` and its name from `adb devices` after `adb`.
1. Make the screen small. 720 pixels at a density of 360 are 720 / (360 / 160) = 320 dp:
``` In a terminal
adb shell wm size 720x1280
adb shell wm density 360
adb shell settings put system font_scale 2.0
```
2. Open your app and finish the main task. Take a picture of each screen where something is cut off, hidden or can't be tapped.
3. Put everything back:
``` In a terminal
adb shell wm size reset
adb shell wm density reset
adb shell settings put system font_scale 1.0
```
4. Let a test watch it from now on. In Flutter, a row that doesn't fit makes a widget test fail by itself:
``` Dart, inside testWidgets
tester.view.physicalSize = const Size(320, 640);
tester.view.devicePixelRatio = 1;
tester.platformDispatcher.textScaleFactorTestValue = 2;
addTearDown(tester.view.reset);
addTearDown(tester.platformDispatcher.clearAllTestValues);
await tester.pumpWidget(const MyApp());
```
A line such as `A RenderFlex overflowed by 40 pixels on the right` tells you what to repair. Letters in tests are wider than real ones, so this test is strict.
5. On an iPhone or in the simulator, choose the smallest model and the largest size in Settings, Accessibility, Display & Text Size, Larger Text.
6. When you can borrow one: use an old, cheap phone as your only phone for a day, and write down everything that annoys you.
q: 4% of your users are on an old system version that causes a third of your crashes. Drop it?
a: First look at who they are. Per person they crash about twelve times as often as the others, so they already have the worst app. That's a reason to look for the one or two bugs behind it, not to lose these people. And 4% may be people without another way to reach their money. If you do drop it, their phones stop getting updates but keep the last version. So tell them early, keep that version working on the server, and offer another way in.
got: You can name your five test phones and why each is on the list.
ref: Android: core app quality | https://developer.android.com/docs/quality-guidelines/core-app-quality?hl=en
ref: Android: support different screen sizes | https://developer.android.com/develop/ui/compose/layouts/adaptive/support-different-screen-sizes?hl=en
ref: Android 16: large screens ignore orientation locks | https://developer.android.com/about/versions/16/behavior-changes-16?hl=en
bars: The same cold start of one example app | ms
Your phone | 600 | two years old, top model
The most common phone of your users | 1500 | a mid-range model
The slowest tenth | 3900 | little memory, almost full
The same phone when it's hot | 5200 | the processor slows itself down

== ma11y | 5 | Accessibility is the test of your design
what: Some people can't see your screen, can't hit small targets, can't tell red from green or can't hear. On some days that's you: in bright sun, with one hand, with a crying child.
Four checks find most problems:
- **Screen reader:** can you finish the main task with your eyes closed?
- **Text at the largest size:** does anything get cut off?
- **Contrast:** at least **4.5 to 1** for normal text, 3 to 1 for large text.
- **Touch targets:** about 48 dp on Android, 44 points on iOS.
In many countries it's also the law.
know: An icon button without a label is read as "button". Button for what?
part: Your app has a second screen
A **screen reader** is a system feature that reads the screen aloud. It's called TalkBack on Android and VoiceOver on iOS. The user swipes right to move to the next element, and taps twice to press it.
It doesn't look at your pixels. The app gives the system a second description of the screen: a tree of elements, each with a **label** (what is it?), a **role** (a button, a heading, a field) and a **state** (on, off, disabled). Flutter calls this the **semantics tree**.
Standard buttons and texts fill in this tree for you. A picture of an arrow can't, because nothing in the picture says "send". So the tree says only "button".
You add the missing words yourself. On Android that's `contentDescription`, on iOS `accessibilityLabel`. In Flutter, an `IconButton` takes a `tooltip`, and `Semantics` covers the rest. Pictures that only decorate should be left out of the tree, for example with `ExcludeSemantics`.
film: What the screen reader sees
A box 2,4 44x92 The screen
B box 54,4 44x92 The tree
a chip 8,24 32x18 Balance 500
b icon:rocket 8,54 32x34 
~x chip 60,24 32x18 text: Balance 500
~y chip 60,60 32x18 button
> a hot; b hot :: You see a balance and a rocket. You guess that the rocket sends money.
> a plain; b plain; B hot; x show :: The system gets a second description. The text describes itself.
> x plain; y show bad :: The rocket has no words. All the tree can say is "button".
> y good "button: Send" :: You add a label. Now the screen reader says what the button does.
> B plain; b good; y good :: The pixels never changed. Both screens now tell the same story.
quiz: Your button is only a picture of an arrow. What does a screen reader know about it?
- That it means "send" :: Nothing in the picture says so. You have to add that word.
* That it's a button :: The label is missing, so you add it, for example with a `tooltip`.
- What the arrow looks like :: It doesn't look at your pixels. It reads a tree of elements.
part: Eyes, fingers and big text
**Contrast** compares the brightness of the text with the brightness behind it. Black on white is 21 to 1, the highest value. The light grey `#999999` on white looks elegant and reaches only about 2.8 to 1. The darker `#666666` reaches about 5.7 to 1 and passes.
A **touch target** is the area that reacts to a finger. It may be larger than the icon you see. A 24 dp icon can sit in a 48 dp area.
**Large text** is a system setting, and many people use it. Text gets cut off when its box has a fixed height. Let boxes grow with their text, and let the page scroll.
quiz: Large text gets cut off in your button. How do you fix it?
* Let the button grow with its text :: Text gets cut off when its box has a fixed height.
- Stop the text from growing :: Then the people who need large text can't read it.
- Use a smaller font in this button :: The people who chose large text need it here too.
part: Tell people what changed
You notice a new message at the bottom because your eye catches the movement. Someone with a screen reader is listening to another element and hears nothing.
So a change that matters has to be **announced**. In Flutter, `Semantics(liveRegion: true)` asks the system to read a text when it changes. Android has live regions too, and iOS apps can post an announcement. Use this for errors and results, and not for each small update.
part: A worked example
The wallet's send screen has an amount field, a contact and an arrow button. Someone types 900 with a balance of 500. The border turns red, and that's all.
With the screen reader you hear "edit box, 900" and then "button". You press it, and nothing seems to happen.
Three changes repair it:
``` Dart
TextField(
  decoration: InputDecoration(
    labelText: 'Amount',
    errorText: tooMuch ? 'You have 500' : null,
  ),
),
IconButton(
  tooltip: 'Send money',
  icon: const Icon(Icons.arrow_forward),
  onPressed: send,
),
```
`labelText` names the field. `errorText` puts words below it, so the message no longer depends on red. `tooltip` gives the button its name. Then you try it again with your eyes closed, because only that shows whether the whole task works.
part: Common mistakes
- **Putting the role in the label.** "Send button" is read as "Send button, button". Write only "Send".
- **Switching off large text.** The layout stays pretty, and people who need the setting can't read it. Fix the box, not the text.
- **Trusting an automatic check alone.** It finds a missing label. It can't tell that "Image 4" is a useless one. Listen to it yourself.
- **Adding a hidden gesture.** If deleting works only by swiping, some people can't do it. Offer a button or a menu too.
ai: It gives every picture a description, including decoration. Then the screen reader reads "blue line, blue line, blue line".
do: Check your app's main screen in three ways. An emulator is enough for steps 1 and 2.
1. Add this test in Flutter. Replace `SendPage` with your screen:
``` Dart
testWidgets('send page is accessible', (t) async {
  final handle = t.ensureSemantics();
  await t.pumpWidget(
    const MaterialApp(home: SendPage()));
  await expectLater(
    t, meetsGuideline(labeledTapTargetGuideline));
  await expectLater(
    t, meetsGuideline(androidTapTargetGuideline));
  await expectLater(
    t, meetsGuideline(textContrastGuideline));
  handle.dispose();
});
```
Run `flutter test`. A failure names the element that has no label, is too small or is too pale.
2. Double the text size, and open each step of your main task:
``` In a terminal
adb shell settings put system font_scale 2.0
```
Look for cut or overlapping text. Set it back with `1.0`.
3. On a phone, turn on TalkBack or VoiceOver in the accessibility settings. Close your eyes and finish the main task. Write down each place where you didn't know what to do. Without a phone, set `showSemanticsDebugger: true` in your `MaterialApp`: it draws the labels over the screen. For the iOS simulator, use Xcode's Accessibility Inspector.
q: An error is shown by a red border. Who doesn't find out about it?
a: People who can't see red well, and people with a screen reader. The border is only pixels, so nothing about it reaches the tree that the screen reader uses.
Add a text and an icon, connect the text to the field, and have it announced when it appears. Colour may support a message, but it must never carry it alone.
got: You can finish your app's main task with a screen reader, and you test it with each release.
ref: Flutter: accessibility testing | https://docs.flutter.dev/ui/accessibility/accessibility-testing
ref: Android: make apps more accessible | https://developer.android.com/guide/topics/ui/accessibility/apps?hl=en
ref: Flutter: accessibility | https://docs.flutter.dev/ui/accessibility
sim: contrast

== ml10n | 0 | Every language, every number
what: Translating words is the easy part. What breaks apps:
- **Length:** a short English label can double in another language.
- **Plurals:** English has two forms, Arabic has six. "1 item(s)" isn't a solution.
- **Direction:** Arabic and Hebrew run from right to left, and the whole layout mirrors.
- **Numbers and dates:** 1,234.50 in one place is 1.234,50 in another, and 03/04 is two different days. Some languages have their own digits.
- **Glued sentences:** "You sent" + amount + "to" + name can't be translated.
Give translators whole sentences with named gaps.
know: Bangla digits, or an amount with commas in groups of two and three, break any code that expects plain digits.
part: English hides the problem
You write a screen in English, and it looks finished. Every button fits, every sentence reads well. That's because you built it around English without noticing: its short words, its two plural forms, its direction and its way to write numbers.
Two words help here. **Internationalization** means building the app so that it can take any language. **Localization** means adding one language. The first is your job and happens once. The second is a translator's job. If a translator needs you to change code, the first part isn't done.
part: Text that grows, and layouts that turn
A translated label is often longer than the English one, and the shorter the English word, the bigger the difference. So give a label room to grow or to wrap, and never fix its width.
Then there's direction. Arabic and Hebrew are read from right to left, and the **whole screen** turns with them. The back button moves to the right, and lists start on the right. Numbers and phone numbers still run from left to right inside the text.
Your toolkit does most of this, if you stop saying "left" and "right" and say **start** and **end**. In Flutter that's `EdgeInsetsDirectional.only(start: 16)`, on Android `layout_marginStart`, on iOS the leading and trailing edges. Arrows that mean "back" must turn as well. A logo or a clock doesn't.
film: One screen, three languages
S box 2,4 96x62 Your screen
b chip 8,22 24x11 Back
p chip 66,22 26x11 Help
s chip 8,46 26x11 Send
> s hot :: In English, the button is as wide as you drew it, and the word fits.
> s bad "Überwei…" :: The German word is longer. With a fixed width, the end is cut off.
> s 44x11 good "Überweisen" :: Let the button follow its text, and it fits.
> s 26x11 plain "إرسال"; b hot "رجوع"; p hot "مساعدة" :: Now Arabic. The words are right, but people read from the right, and the screen still starts on the left.
> b 68,22; p 8,22; s 66,46 hot :: With start and end instead of left and right, everything changes sides by itself.
> b good; p good; s good :: One layout, three languages, and no special case in the code.
part: Whole sentences, with gaps
Suppose you build `"You sent " + amount + " to " + name`. In Japanese the verb comes last. A translator who gets the pieces "You sent" and "to" can't put them in that order.
So the translation file holds the **whole sentence**, with named gaps: `You sent {amount} to {name}`. Each language places the gaps where it needs them.
Plurals work the same way. Unicode, the group that defines characters for all computers, also collects the plural rules of languages. It has up to six categories: `zero`, `one`, `two`, `few`, `many` and `other`. English uses `one` and `other`. Japanese uses only `other`. In Russian, 1 and 21 are `one`, 2 is `few`, and 5 is `many`. No `if` of yours will get all of that right, so the file carries one sentence for each category, and a library picks it.
part: Numbers have a look and a value
The value is 1234567.5. How it **looks** depends on the **locale**, a language together with a region: `1,234,567.5` in English, `1.234.567,5` in German, and `১২,৩৪,৫৬৭.৫` in Bangla.
Keep the value in your code and on your server, and create the look at the last moment, on the screen. For the server, send plain digits. Never read a number back from formatted text without the same locale: "1.234" is a bit more than one in English, and more than a thousand in German.
part: A worked example
The wallet shows "2 payments". This is the entry in a Flutter translation file, and the call on the screen:
``` app_en.arb
"payments": "{n, plural, one{{n} payment} other{{n} payments}}",
"@payments": {"placeholders": {"n": {"type": "int"}}}
```
``` Dart
Text(AppLocalizations.of(context)!.payments(count))
```
The first line has a gap `n` and one sentence for each English category. The second says that `n` is a whole number. The Dart line hands over the count and knows no grammar. The Russian file adds `few` and `many`, and nobody touches the code.
part: Common mistakes
- **Reading digits typed by a person with `int.parse`.** In Dart, `int.tryParse('১২')` gives `null`. The person typed a correct 12. Use a number parser that knows the locale.
- **Deciding the currency by the language.** Someone who reads German can still pay in dollars. The currency belongs to the amount, so store them together.
- **Reusing one word in two places.** "Open" on a button and "Open" as a state may be two words elsewhere. Use two entries, each with a note for the translator.
ai: It builds sentences from pieces and formats money by hand. It's right for the language you asked in.
do: Android has two test languages built in, and you only need an emulator.
1. In `android/app/build.gradle.kts`, inside `android { buildTypes { … } }`, add this and install a debug build:
``` Kotlin
getByName("debug") { isPseudoLocalesEnabled = true }
```
2. Turn on the developer options, because the test languages are hidden without them: in the emulator's Settings, open "About" and tap the build number seven times. Then open the languages list and tap "Add a language". The test languages are near the top. The first is English with accents, called "English (XA)" or "Pseudo-Accents". Move it to the top of your list. Android's own texts now have accents and are longer.
3. Do the same with the Arabic one, called "(XB)" or "Pseudo-Bidi". Its name is written backwards. The system screens now run from right to left.
4. A native app follows at once. Flutter has its own texts, so wrap the app to see both effects:
``` Dart, in MaterialApp
builder: (context, child) => Directionality(
  textDirection: TextDirection.rtl,
  child: MediaQuery.withClampedTextScaling(
    minScaleFactor: 1.4, child: child!),
),
```
5. Walk through every screen. Mark each cut text, each margin on the wrong side and each arrow that points the wrong way. Each one is a "left", a "right" or a fixed width in your code.
q: Where should "1 payment, 2 payments" be decided?
a: In the translation file, with the plural rules of each language, not with an `if` in the code. Your `if (n == 1)` is English grammar, and it's wrong for hundreds of millions of people.
got: You can add a language without touching any code.
ref: Unicode: plural rules for each language | https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html
ref: Android: support other languages and right-to-left | https://developer.android.com/training/basics/supporting-devices/languages?hl=en
sim: stretch

== mgolden | 0 | Pictures as tests
what: A **screenshot test** draws a screen, compares it with a saved picture and complains if pixels differ. In one second it notices what no other test sees: a text cut off, a colour gone, a button behind the keyboard.
It works if you keep it **calm**: one machine, one font, fixed data, no animation, no clock. And if someone really **looks** at the difference before accepting the new picture.
Use it for the states that people forget: empty, error, long names, large text, dark, right-to-left.
know: Golden files in Flutter are this. Fonts are drawn slightly differently on each system, so compare on the same system.
part: What other tests can't see
A normal test asks a question that you thought of: "is there a text with 500?" It says yes, even if that text is white on white, or half of it is outside the screen. You can't write a check for every way a screen can look wrong.
So turn it round. Take a picture of the screen when it's right, and keep it with the code. From then on, the test draws the screen again and compares. It doesn't know what is wrong. It only knows that something **changed**.
The saved picture is called the **golden file**, or the reference. Flutter has this built in. Android has libraries and a tool for Compose previews, and iOS teams usually add a library.
part: How the comparison works
1. The test builds the screen, or one component, with fixed data. In Flutter there's no phone involved: the test draws into memory.
2. It turns the result into an image and compares it with the golden file, pixel by pixel.
3. If they're equal, the test passes. If one pixel differs, Flutter's standard comparison fails and writes pictures that show the difference.
4. A person looks. Either the code is wrong and gets fixed, or the change was wanted, and the new picture becomes the golden file.
Step 4 is the actual test. The machine finds the difference, and only a person can say whether it's good.
film: The picture that notices
G box 2,4 40x58 Saved picture
g chip 8,20 28x18 Mina 500
h chip 8,42 28x11 Pay
N box 58,4 40x58 New picture
n chip 64,20 28x18 Mina 500
m chip 64,42 28x11 Pay
R chip 28,72 44x18 equal
> R good :: The test draws the screen again and compares it with the saved picture. Every pixel is the same.
> m 64,47 hot; R bad "button moved" :: Someone changes a margin in a shared component. No other test fails, because the button is still there and still works.
> h 8,47 good; m good; R good "equal" :: You look at it and you wanted this. So you accept the new picture, and it becomes the reference.
> m plain; h plain; n bad "Mina 14:03"; R bad "text differs" :: Next day it fails again. Nobody changed the code. The screen shows the time, and the time moved on.
> n good "Mina 500"; R good "equal" :: With fixed data, the test is calm again. Now a red result always means that somebody changed something.
part: Keep it calm
A test that fails without a reason teaches people to ignore it. Pictures have many such reasons, so remove them one by one:
- **Time and data.** Hand in a fixed clock and fixed records. [[mfake|Fakes]] do this.
- **Movement.** Stop animations, or move them to their end before the picture.
- **Network pictures.** Replace them with a local one.
- **Fonts.** Each system smooths letters in its own way, so a Mac and a Linux server produce different pixels. Create and compare the pictures on **one** kind of machine, usually the build server. By default, Flutter's tests draw a test font with plain boxes instead of letters. That's calmer, and it still shows length and position.
part: Choose what to photograph
Two hundred pictures of whole screens sound thorough. But when the shared button changes, all two hundred fail, and nobody looks at two hundred pictures.
Photograph **components** in all their states, because each change then shows up in one place. Add whole screens only for the few that matter most. Spend your effort on the states that people don't see while they work: empty, error, a very long name, large text, dark colours, right to left.
part: A worked example
A payment row shows a name and an amount. At work, everyone tests with "Mina". The team adds a picture with a 26-letter name. It shows at once that the amount is pushed off the edge.
They let the name shrink and end with dots, and accept the picture. Months later, someone removes that rule during a cleanup. The logic tests stay green, because name and amount are both still in the code. The picture turns red, and the bug never leaves the laptop.
part: Common mistakes
- **Updating everything with one command.** It turns red into green without a look. Update only the files you expect to change, and show the pictures in the review.
- **Comparing with a loose tolerance.** Allowing 2% difference sounds kind, but a missing icon is smaller than that. Remove the cause of the noise first.
- **Using pictures for logic.** Whether the total is right belongs in a unit test. That's faster, and it says what's wrong.
ai: When 60 pictures differ, it updates all 60. That switches the test off without anyone saying so.
do: Try it in any Flutter project. You don't need a phone.
1. Save this as `test/row_test.dart`:
``` Dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
void main() => testWidgets('row', (t) async {
  await t.pumpWidget(const MaterialApp(
    home: Scaffold(body: Row(children: [
      Text('Mina'), Spacer(), Text('500'),
    ])),
  ));
  await expectLater(find.byType(Scaffold),
      matchesGoldenFile('row.png'));
});
```
2. Run `flutter test --update-goldens test/row_test.dart` and open `test/row.png`. You see boxes instead of letters: that's the test font.
3. Run `flutter test test/row_test.dart`. It passes.
4. Change `500` to `5000` and run step 3 again. You'll see "Pixel test failed" with the number of different pixels.
5. Open the folder `test/failures`. It has the old picture, the new one, and two that show only the difference.
6. Now replace `Mina` with a name of 80 letters, run step 2 again and look at the picture. The test also reports an overflow, and the striped edge in the picture shows where the row doesn't fit.
q: A tiny change in a shared button breaks 200 pictures. Is that good or bad?
a: Both. It's true: 200 screens changed. But nobody looks at 200 pictures. Test components once, in all their states, and keep pictures of whole screens for the few that matter.
got: You see an unwanted visual change before your users do, and your team still trusts the pictures.
ref: Flutter: comparing with golden files | https://api.flutter.dev/flutter/flutter_test/matchesGoldenFile.html
ref: Android: screenshot testing | https://developer.android.com/training/testing/ui-tests/screenshot?hl=en
decide: The picture differs. What now?
@1 Did you want this change?
Yes -> 2
No -> =You've found a bug before your users did. That's what the test is for. Fix the code.
@2 Did you look at every changed picture, not only the first?
No -> =Look. Behind 40 expected changes hides the one that nobody wanted.
Yes -> 3
@3 Do the pictures also differ when nothing changed at all?
Yes -> =The test isn't calm. Fix the font, the data, the clock and the machine, before people stop believing it.
No -> =Accept the new pictures, and say in the commit why they changed.
