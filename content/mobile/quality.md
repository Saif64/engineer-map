== mtest | 5 | Tests that earn their time
what: A test is worth something if it **fails when users would be hurt**, and only then. So start from what must never happen, and then choose the cheapest place to check it.
- **Rules** (limits, totals, dates): fast tests without a phone. Have hundreds.
- **Pieces working together** (database, outbox, screen states): fewer, with a fake server.
- **Whole journeys** on a device (log in, pay): a handful, for what would cost you your sleep.
A high coverage number proves that lines ran, not that anything was checked.
know: You've seen a suite where every change breaks 40 tests and no real bug was ever caught. Those tests check how the code is written, not what it does.
ai: It writes twenty tests that repeat the code in other words. Break the code on purpose. If they stay green, delete them.
do: List five things your wallet must never do. Write one test for each at the cheapest level possible. Then add each bug to the code and see whether its test notices.
q: You have time for one device test. Which one?
a: The path that earns money or trust and crosses the most borders. In the wallet: log in, pay, lose the network, come back, and see it sent once. Everything else can be tested without a phone.
got: You can delete a test and explain why nobody will miss it.
ref: Android: fundamentals of testing | https://developer.android.com/training/testing/fundamentals?hl=en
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
ai: It mocks everything, including the thing under test. The test then proves that the mocks work.
do: Write a fake server for your wallet with four switches: slow, lost answer, error, old version. Use it for all outbox tests, and in the app during development.
q: A test fails once in 50 runs. Do you run it again until it's green?
a: No. Once in 50 is information: something depends on order or time. Run it 500 times, with random order and a slow processor, until it fails often. Then find what it waits for. Sometimes the bug is in the app.
got: Your test suite runs in any order, at any hour, without a network, and gives the same answer.
ref: Android: test doubles | https://developer.android.com/training/testing/fundamentals/test-doubles?hl=en
ref: Eradicating non-determinism in tests (Martin Fowler) | https://martinfowler.com/articles/nonDeterminism.html
spot: This test fails about once a month. Which line is to blame?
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
ai: It lays out a screen for the one size in the picture. Ask for the smallest width with the largest text.
do: Get the oldest cheap phone your users really have. Use your app on it for one whole day as your only version. Write down everything that annoys you.
q: 4% of your users are on an old system version that causes a third of your crashes. Drop it?
a: First look at who they are. 4% may be people without another way to reach their money. If you do drop it, tell them early, keep the last version working on the server, and offer another way in.
got: You can name your five test phones and why each is on the list.
ref: Android: core app quality | https://developer.android.com/docs/quality-guidelines/core-app-quality?hl=en
ref: Android: support different screen sizes | https://developer.android.com/develop/ui/views/layout/responsive-adaptive-design-with-views?hl=en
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
ai: It gives every picture a description, including decoration. Then the screen reader reads "blue line, blue line, blue line".
do: Turn on TalkBack or VoiceOver, turn off the display, and send money in your own app. It'll take ten minutes and change how you build.
q: An error is shown by a red border. Who doesn't find out about it?
a: People who can't see red well, and people with a screen reader. Add a text and an icon, connect the text to the field, and have it announced when it appears. Colour may support a message, never carry it alone.
got: You can finish your app's main task with a screen reader, and you test it with each release.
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
ai: It builds sentences from pieces and formats money by hand. It's right for the language you asked in.
do: Switch your app to a pseudo language: every text 40% longer and full of accents. Then switch it to right-to-left. Take pictures of all the screens and mark what broke.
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
ai: When 60 pictures differ, it updates all 60. That switches the test off without anyone saying so.
do: Take one important screen and create pictures for eight states. Then change a padding in a shared component and see who notices.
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
