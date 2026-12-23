== msign | 5 | Signing: who are you?
what: Your app is signed with a private **key**. The phone uses the signature for two things: nobody changed the file, and an update comes **from the same people** as the app that's already there.
So the key is your app's identity. If someone steals it, they can sign as you. If you lose it, you can't update your own app.
On Android with **Play App Signing**, Google keeps the real key, and you hold an **upload key** that can be replaced. On iOS, certificates and **provisioning profiles** say who may build, for which app and which phones.
know: You've met an "expired certificate" on release day. Now you know what it was guarding.
ai: It puts the key and its password into the repository so the build works. Everyone who ever sees the repository can now sign as you.
do: Write down for your app: where's each key, who can use it, what if it's lost, what if it's stolen? Then check the history of your repository for keys.
q: Your upload key was in a public repository for an hour. What do you do?
a: Treat it as stolen. Ask for a new upload key, change all passwords next to it, look for uploads that you didn't make, and move signing into the build system. Deleting the file doesn't help, because the history and copies remain.
got: A new colleague can make a release without ever seeing a key.
ref: Android: sign your app | https://developer.android.com/studio/publish/app-signing?hl=en
ref: Apple: the code signing process | https://support.apple.com/guide/security/app-code-signing-process-sec7c917bf14/web
arch: D Developer user 0,0; B Build_machine server-cog 1,0; U Upload_key key 2,0; S App_store globe 1,1; K App_signing_key lock 2,1; P Phone smartphone 1,2; X Attacker venetian-mask 0,2
D>B a tested change :: People don't sign. The build machine does.
B>U sign the upload :: The key sits in a vault, and only this job may use it.
B>S upload :: The store checks: is this really the team we know?
S>K sign for the phones :: With Play App Signing, this key never leaves Google.
S>P update :: The phone compares the signature with the installed app.
P>P same signer: install :: That's how it keeps your data and your permissions.
X!P a changed app with my own key :: Another signature. The phone refuses it as an update.

== mrelease | 5 | You can't roll back a phone
what: On a server, a bad version is gone in a minute. On phones, **it stays**. You can stop more people from getting it, but those who have it keep it until they install the next one, and some never do.
So make the first step small: a **staged rollout** to 1%, look at the numbers, then more. On Google Play you choose the steps and can halt. Apple's phased release takes seven days: 1, 2, 5, 10, 20, 50, 100%, and you can pause it.
"Rolling back" means releasing the old code again, with a higher number.
know: You press "release", and an hour later the first crash comes in. What can you do in that moment? Decide it before you press.
ai: It writes a release script that goes to 100%. It has never waited two days for a store review with a crash in the wild.
do: Write your release plan on one page: the steps, how long you wait at each, which number stops it, who decides, and what you do then.
q: At 5%, the crash rate is the same as before. Is it safe to go on?
a: Only if enough people did the important things. Look at the number of sessions, and at payments and logins, not only at crashes. A broken Pay button doesn't crash. And the first ones to update aren't typical users.
got: You've stopped a rollout because of a number, not a feeling.
ref: Google Play: staged rollouts | https://support.google.com/googleplay/android-developer/answer/6346149?hl=en
ref: Apple: phased releases | https://developer.apple.com/help/app-store-connect/update-your-app/release-a-version-update-in-phases/
sim: rollout

== mflag | 5 | Feature flags and kill switches
what: A **flag** is an `if` that your server decides. It separates two things that people confuse: **shipping code** and **switching on a feature**.
Ship the new payment flow switched off. Turn it on for your team, then for 1%, then for all. If it goes wrong, turn it off, in minutes and without a store.
Rules for a phone:
- The app must work when the flag server **can't be reached**. Keep the last answer and have a safe default.
- Decide **once** per session, so the screen doesn't change under someone's finger.
- **Delete** old flags. Each one doubles the number of apps you ship.
know: You've commented out a feature shortly before a release. A flag is that, without the release.
ai: It adds a flag and never a date for removing it. After a year, nobody dares to touch any of them.
do: Put a kill switch around the riskiest part of your wallet. Try it: how long until all open apps have noticed? What does someone see who's in the middle of a payment?
q: Is a flag a security check?
a: No. The owner of the phone can turn it on in the app. A flag may hide a button. Whether someone may use the feature is decided by the server with each request.
got: For every risky feature you know the switch, the default, and the date on which it gets deleted.
ref: Feature toggles (Pete Hodgson) | https://martinfowler.com/articles/feature-toggles.html
ref: Firebase: Remote Config | https://firebase.google.com/docs/remote-config?hl=en
seq: T You user; F Flag_server server; A App smartphone; S Your_server database
A>F which features are on? :: At the start, in the background. It never waits for this.
F>A new payment flow: on for 5% :: The app keeps this answer for the next time.
A>S payment with the new flow :: One of those 5%.
S#! errors go up :: Only for the new flow. The old one is fine.
T>F switch it off :: One click, and no release.
A>F which features are on? :: The next time each app asks.
F>A new payment flow: off :: Within minutes for active users.
A# back to the old flow :: The old code is still in the app. That's the price of the switch.
A~F which features are on? :: Someone in a tunnel can't ask.
A# last answer, or the safe default :: So the default must always be the harmless choice.

== mcompat | 5 | Old versions never die
what: Look at your numbers: people use dozens of versions of your app at the same time. Some don't update for years. **Every one of them** calls your server today.
So the server keeps old promises: add fields, never remove or rename them, and give old apps an answer that they understand.
And the app needs one thing from its very first day: an answer to **"you're too old"**. The server sends the lowest version it supports, and the app shows a friendly screen that leads to the store. You can't add this later to an app that's already out there.
know: An API change that was "only a small rename" and a week of one-star reviews from people on old versions.
ai: It changes the server and the app in the same change, and all tests pass. In the real world, only the server is new.
do: Install a version of your app from a year ago and use it for ten minutes. Write down what's broken. Then find out how many people use it.
q: When is it right to force people to update?
a: When going on would hurt them: a security hole, lost money, a server that can't serve them any more. Not for a new design. Tell them early, first as advice, then as a must. And remember that some phones can't install the new version.
got: You know the oldest version that still works with your server, and how many people are on it.
ref: Android: in-app updates | https://developer.android.com/guide/playcore/in-app-updates?hl=en
ref: Google: API design, compatibility | https://google.aip.dev/180
bars: Users per app version, 30 days after a release (example) | %
The new version | 62 | the ones you think about
One version back | 17 | updates are off, or there's no Wi-Fi
2 to 5 versions back | 14 | on their phones nothing seems wrong
Older than a year | 7 | in a million users, that's 70,000 people

== mcrash | 5 | Crashes, hangs and what they tell you
what: You weren't there when it crashed. All you get is a **report**: the thread, the line, the phone, the version. Its quality decides how fast you can fix it.
- Upload the **symbols** for each build. Without them you read addresses, not names.
- Add **breadcrumbs**: the last screens and events, with nothing personal in them.
- **Group** by cause, and sort by **how many people** are hit, not by how often.
Three kinds: a **crash**, a **hang** (on Android an ANR) and a quiet **end by the system** because of memory. The last one leaves almost no trace.
know: "Crash-free users 99.5%" sounds good. With a million users it's 5,000 people.
ai: It wraps the crashing line in a catch-all. The crash is gone from the report, and the user looks at an empty screen.
do: Build a release with a hidden crash, a hang and a memory problem. Let a friend trigger them. Find all three from the reports alone.
q: The top crash is in a system library, and your code isn't in the trace. What do you do?
a: Look at what the reports have in common: phone, system version, screen, last breadcrumb, free memory. It's usually something you did a moment before, such as closing something twice. The pattern leads you there.
got: From a crash report you can say who's hit, since when, and what they were doing.
ref: Android vitals: thresholds for crashes and ANRs | https://developer.android.com/topic/performance/vitals?hl=en
ref: Flutter: obfuscation and readable stack traces | https://docs.flutter.dev/deployment/obfuscate
decide: Your crash rate went up. Where do you look?
@1 Did it start with a new app version?
Yes -> 2
No -> 3
@2 Is the rollout still running?
Yes -> =Halt it now, then look for the cause. Stopping costs nothing. Waiting costs users.
No -> =Turn off the flag of the newest feature if there is one. Then prepare a fix and release it in steps.
@3 Did something change on your server, or in the settings of a library?
Yes -> =Undo that. An app often crashes because of an answer that it never expected.
No -> 4
@4 Is it one phone maker or one system version?
Yes -> =A system update probably changed something. Get exactly that phone, or rent it in a test lab.
No -> =Look at the date. New month, new year, a certificate that ran out, a number that got too big?

== mvitals | 5 | Measuring real phones
what: Your trace shows one phone on your desk. What people feel is spread over a million different ones. So let the app measure itself, and look at the **distribution**, never at the average.
Start with five numbers: cold start, late frames on the main screens, waiting time for the main actions, crash-free users, and finished payments.
Watch the **slow tail**: the 90th or 95th percentile. That's where the people are who leave without telling you.
Google Play has limits of its own. Above **1.09%** of daily users with a crash or **0.47%** with an ANR, it may show your app to fewer people.
know: The average start is 1.4 s and everyone is happy. One in ten waits for five seconds, and nobody in the meeting knows.
ai: It gives you code that logs a time. Which time matters to people is your decision.
do: Measure cold start and one main action in your own app for a week. Draw the distribution. Then split it by phone memory and look again.
q: The median start gets better and the 95th percentile gets worse. Did you improve it?
a: For most people, a little. For those who already had the worst, you made it worse. Find out what they have in common. Often it's old phones, where your new cache doesn't fit into memory.
got: You can say how the slowest tenth of your users experience your app, in numbers.
ref: Android vitals | https://developer.android.com/topic/performance/vitals?hl=en
ref: Apple: improving your app's performance | https://developer.apple.com/documentation/xcode/improving-your-app-s-performance
bars: Cold start of one example app | ms
Average | 1400 | the number in the presentation
Median | 1000 | half of all people wait less than this
90th percentile | 3100 | one in ten waits longer
99th percentile | 7800 | one in a hundred. Of a million users, that's 10,000 people

== mci | 0 | The release pipeline
what: A release made by hand depends on one laptop and on one person's memory. A **pipeline** does the same steps each time: check, test, build, sign, upload, and tell people.
Three goals: **the same input gives the same app**, nobody needs the key, and a small fix can be out **today**.
Phones add slow parts: iOS builds need a Mac, device tests take minutes, and the store's review takes hours or days. So test early what's cheap, and late what's expensive.
know: "Who has the certificate?" on a Friday evening.
ai: It writes the pipeline file quickly. It also copies versions that nobody fixed, so the same code gives a different app next month.
do: Delete your project from your laptop, get it fresh, and make a release by following only what's written down. Every question you have is a missing step.
q: Your pipeline takes 50 minutes. Where do you start?
a: Look at which step takes the longest and which ones wait for no reason. Keep downloaded packages between runs, run independent parts side by side, and move device tests to the night. People stop waiting for checks after about ten minutes, and then stop reading them.
got: Anyone on the team can release a fix today, without your help.
ref: Continuous integration (Martin Fowler) | https://martinfowler.com/articles/continuousIntegration.html
ref: Flutter: continuous delivery | https://docs.flutter.dev/deployment/cd
arch: C Change git-branch 0,0; Q Quick_checks circle-check 1,0; B Build_and_sign server-cog 2,0; D Device_tests smartphone 2,1; I Internal_testers users 1,1; S Store_1% globe 0,1; N Numbers activity 0,2
C>Q analyse and unit tests :: Three minutes. Most mistakes end here.
Q>B build once :: The same file goes all the way. It's never built again for "the real release".
B>D ten journeys on five phones :: Slow, so only for what got this far.
D>I the team uses it for a day :: People notice what no test asks.
I>S 1% of users :: The first real test.
S>N crashes, starts, payments :: The pipeline doesn't end at the store. It ends at the numbers.
N!S halt :: A bad number stops the rollout without a meeting.

== mstorepol | 0 | The stores make rules
what: Between you and your users stands a company with its own rules. They decide whether you ship, and they change every year.
- **Review:** hours or days, sometimes a no. Plan for it before a launch date.
- **Yearly deadlines:** Google Play asks for a recent target version each August, and without it you can't ship updates.
- **Payments:** digital goods usually have to go through the store's payment system. The rules differ by country and are changing.
- **Code:** an iOS app may not download code that changes what it does.
- **Accounts:** if people can create one in the app, they must be able to delete it there.
know: A reviewer who can't log in rejects the app. Give them a test account and a note.
ai: It knows last year's rules. Read the page itself, and look at its date.
do: Read Apple's review guidelines once, completely. It takes an hour. Mark the five points that concern your app.
q: Your update was rejected two days before a campaign. What should have been different?
a: The code should have been in the store weeks earlier, switched off by a flag. Then the campaign only needs a switch. Never tie a date to a review.
got: No rule of a store has surprised you for a year.
ref: Apple: App Store review guidelines | https://developer.apple.com/app-store/review/guidelines/
ref: Google Play: target API level requirements | https://support.google.com/googleplay/android-developer/answer/11926878?hl=en
decide: Can you ship this change without a new store version?
@1 Is it text, prices, pictures or an order of blocks that the app already understands?
Yes -> =Yes, from your server. That's content.
No -> 2
@2 Is the code already in the released app, behind a flag?
Yes -> =Yes, switch it on. Don't hide features from the reviewer, though. Say in the notes what's behind the flag.
No -> 3
@3 Does it change what the app does, with code that would be downloaded?
Yes -> =No. Ship a new version. Read the exact rule before you believe a tool that promises otherwise.
No -> =A new version. Start now, because review and rollout need days.

== manalytics | 0 | Analytics and experiments
what: An event is a sentence about what someone did: "payment confirmed, 3 seconds, second try". Good ones answer a question you had **before** you added them.
On phones, events are kept and sent later. So they arrive late, twice or in the wrong order. Give each one an id and the time it happened.
An **experiment** shows two versions to two random groups and compares them. Decide **before** you start: which number, how big a difference matters, and how long it runs. Stopping when it looks good is the most common way to fool yourself.
know: A dashboard with 400 events, and nobody knows what `btn_click_2` was.
ai: It finds a pattern in any numbers you give it. Ask how many patterns it looked at before it found this one.
do: Write down three questions about your app. For each, name the one event that would answer it. Delete the events that answer no question.
q: Version B has 4% more sign-ups after two days. Ship it?
a: Not yet. Two days can be chance or a weekend. You fixed the length for a reason, so wait. And look at the second number: if more people sign up and fewer stay, B is worse.
got: You can tell a real effect from noise, and say how sure you are.
ref: Trustworthy online experiments (Kohavi and others) | https://exp-platform.com/
ref: How not to run an A/B test (Evan Miller) | https://www.evanmiller.org/how-not-to-run-an-ab-test.html
seq: U Person user; A App smartphone; S Your_server server; D Dashboard activity
U>A confirms a payment :: Something worth knowing happened.
A# event 91, at 14:02, "confirmed" :: Written down on the phone, with an id and the time.
A~S event 91 :: No network in the lift.
A>S events 91 and 92 :: Later, both together. That's kinder to the battery too.
S~A thanks :: The answer gets lost.
A>S events 91 and 92 :: So the app sends them again.
S# 91 and 92 are known: count once :: Without an id, you'd have two payments in your report.
S>D one payment at 14:02 :: At the time it happened, not the time it arrived.
