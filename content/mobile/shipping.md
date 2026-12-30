== msign | 5 | Signing: who are you?
what: Your app is signed with a private **key**. The phone uses the signature for two things: nobody changed the file, and an update comes **from the same people** as the app that's already there.
So the key is your app's identity. If someone steals it, they can sign as you. If you lose it, you can't update your own app.
On Android with **Play App Signing**, Google keeps the real key, and you hold an **upload key** that can be replaced. On iOS, certificates and **provisioning profiles** say who may build, for which app and which phones.
know: You've met an "expired certificate" on release day. Now you know what it was guarding.
part: The problem: a file has no sender
An app is a file. Files get copied, changed and passed on. When an update arrives, the phone has to know whether it comes from you. The name `com.example.wallet` proves nothing, because anyone can type it.
This matters because an update gets everything the old version had: the private folder, the login, the permissions. A false update would walk straight into the [[mproc|sandbox]].
quiz: Someone builds an app with the same name as yours. Why isn't that enough to replace your app?
* The signature isn't yours. :: An update has to come from the same people as the app that's already there.
- The store owns the name. :: Anyone can type a name. The phone needs something better.
- The file is bigger. :: The size proves nothing.
part: How a signature works
You create a **key pair**: two long numbers that belong together. The **private key** stays secret. The **public key** may be seen by everyone, and it travels inside your app in a **certificate**, a small file that names the owner of the key.
1. The build tool calculates a **hash** of the app: a short fingerprint that changes completely when one byte changes.
2. It uses the private key to turn the hash into a **signature**, and adds that to the app.
3. The phone calculates the hash again and checks the signature with the public key.
If the file was changed, the two don't match. And nobody can make a new signature that fits your public key without your private key.
part: Two systems, two questions
**Android** asks: "Is this the **same signer** as last time?" You may create the key yourself, and no authority has to approve it. At the first installation, the phone remembers the certificate. An update needs the same one, or a proven successor.
**iOS** asks: "Did **Apple** approve this signer?" Your certificate is issued by Apple, and a **provisioning profile** joins the app's identifier, the certificates, the rights and, for test builds, the allowed phones. An app from the App Store carries Apple's own signature. If your distribution certificate runs out, you create a new one, and the app keeps its identity.
film: Three updates arrive
P box 52,4 46x92 Phone
i chip 60,24 30x18 wallet, key A
K icon:shield 60,56 30x34 Check
u chip 4,28 34x18 update, key A
~c chip 4,28 34x18 changed file
~x chip 4,28 34x18 fake, key X
> i hot :: The wallet is installed. The phone remembers that its signer has key A.
> i plain; u 4,64 hot; K hot :: An update arrives. The hash fits the signature, and the signer is key A.
> u hide; i good "wallet, new"; K good :: Same signer, so it's installed. The data and the permissions stay.
> i plain; K plain; c show bad :: Someone changes one byte of the update. The hash no longer fits the signature.
> c hide; x show 4,64 hot :: So the attacker signs again, with a key of their own. Now the file is consistent.
> x bad "refused"; K hot :: But key X isn't key A. The phone refuses it as an update, and your data stays closed.
part: Two keys, so that a mistake can be repaired
If the one key that phones remember is lost, no update is possible. If it's stolen, you can't take it back from the phones.
**Play App Signing** splits the job. You sign with an **upload key**, which only proves to Google that the file comes from your team. Google then signs with the **app signing key**, which is the one that phones know. If the upload key is lost or stolen, you ask for a reset. The phones don't notice.
quiz: Your upload key gets stolen. What do your users have to do?
- Install the app again :: Their phones know the app signing key, and that one is safe with Google.
* Nothing :: You ask Google for a new upload key. The phones don't notice.
- Change their passwords :: The upload key only proves to Google that a file comes from your team.
part: A worked example
At 10:00 a developer pushes `upload.jks` and `key.properties` to a public repository. At 11:00 someone notices.
1. Request an upload key reset in the Play Console, using a new key made on a safe machine.
2. Change the passwords that were in the file, and every other place that used them.
3. Look at the list of uploads and at the people who have access to the console.
4. Put the new key into the secret store of the build system. Only the release job may read it.
The thief had the upload key, but not a login to the console. That's a second wall, and the reason why nothing was released. Removing the file from the repository comes last. It's tidying up, not a repair.
part: Common mistakes
- **One laptop has the only key.** The laptop breaks and nobody can release. Keep the key in a vault with a backup and two people who can reach it.
- **Thinking that a signature hides something.** It proves the origin. Everyone can still open the app and read what's inside.
- **Registering only the upload certificate with other services.** A login or map service checks the certificate on the phone. In the store version that's Google's app signing key, so the feature fails only there.
ai: It puts the key and its password into the repository so the build works. Everyone who ever sees the repository can now sign as you.
do: Play both sides with your own app on an emulator. `apksigner` is in the `build-tools` folder of your Android SDK, so add that folder to your path.
1. Build a debug version, install it, and look at its signer:
``` In a terminal
flutter build apk --debug
cd build/app/outputs/flutter-apk
adb install -r app-debug.apk
apksigner verify --print-certs app-debug.apk
```
You see the certificate's owner and its SHA-256 fingerprint.
2. Make a second key and sign the same app with it:
``` In a terminal
keytool -genkeypair -keystore other.jks \
  -alias other -keyalg RSA -keysize 2048 \
  -validity 10000
apksigner sign --ks other.jks \
  --out other.apk app-debug.apk
```
3. Run `adb install -r other.apk`. It fails with `INSTALL_FAILED_UPDATE_INCOMPATIBLE`. It's the same code, but another signer. Delete `other.jks` and `other.apk`.
4. Go to your project folder and search its whole history for keys:
``` In a terminal
git log --all --oneline --name-only -- \
  '*.jks' '*.keystore' '*.p12' '*key.properties'
```
No output is good. If a file shows up, treat that key as stolen, even if it was deleted later.
q: Your upload key was in a public repository for an hour. What do you do?
a: Treat it as stolen. Ask for a new upload key, change all passwords next to it, look for uploads that you didn't make, and move signing into the build system.
Deleting the file doesn't help, because the history and other people's copies remain. The reset does help, because Google then stops accepting the old key. Your users notice nothing, since their phones know only the app signing key.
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
part: Why there's no way back
On a server, you own the machine. You put the old version back, and the next request gets the old code.
A phone belongs to someone else. You can only **offer** an update, and the phone takes it when it's charging, on Wi-Fi, or never. There's also no button for going back: a normal update must have a higher **version code**, the number that the system uses to compare builds. So the old version isn't accepted over the new one.
There's a good reason for that. Old versions have known security holes, and a new version may already have changed the database on the phone.
quiz: The new version is bad. How do you bring the old code back to people's phones?
- Offer the old version again in the store :: The system doesn't accept a lower number over a higher one.
- Remove the app from the store :: Those who have the bad version keep it.
* Release the old code with a higher number :: To the phone, it's a normal update.
part: Make the first step small
If you can't undo a mistake, keep it small. In a **staged rollout**, the store offers the update to a random part of your users. You watch, and then you raise the share.
**Google Play** lets you choose the percentages and decide when to go on. If you **halt**, no additional people get the version. Those who have it keep it. If you resume, the same group is affected.
**Apple's phased release** has fixed steps over seven days. It applies to phones with automatic updates. Anyone can still get the new version by hand in the App Store. You may pause for up to 30 days in total, or release to everyone at once.
film: A halt is not an undo
S icon:globe 2,4 30x34 Store
a chip 42,8 24x18 v1
b chip 72,8 24x18 v1
c chip 42,38 24x18 v1
d chip 72,38 24x18 v1
~n chip 4,44 24x18 v2
> S hot; n show hot :: Four phones run version 1. Version 2 is ready in the store.
> n 42,8 hot; a hide :: A staged rollout offers it to a few. One phone installs it.
> n bad "v2 crash" :: It crashes there. The numbers show it, and you press halt.
> S bad "halted"; b good; c good; d good :: The other three are safe. But the first phone still has the broken version.
> S hot "Store: v3"; b plain; c plain; d plain :: You can't pull version 2 back. You publish version 3: the old code with a higher number.
> n good "v3"; S plain :: The phone is healthy only after it installs that. Until then, its owner lives with the crash.
quiz: You halt a staged rollout at 5%. What happens to those 5%?
* They keep the new version. :: A halt only stops more people from getting it.
- They get the old version back. :: Nothing goes back by itself on a phone.
- Their app stops working. :: The halt changes what the store offers, not what's already installed.
part: Decide the stop rule before you press
While a release runs, everyone wants it to go well. A small rise looks like bad luck. So write down the rule while you're calm: **which number**, compared with **what**, after **how many sessions**, and **who** presses halt.
Compare the new version with the old one **over the same days**. Look at crashes and hangs, and also at the actions that matter, such as finished payments. A failing button leaves no crash report.
part: A worked example
A wallet has 1,000,000 users. All numbers here are examples.
Version 40 goes to 1%, so it's offered to 10,000 people. After a day, 3,000 have installed it. The old version finishes 96 of 100 started payments. The new one finishes 81. There are no extra crashes.
The rule says: halt if the share of finished payments falls by more than 3 points after at least 500 started payments. There were 700, so the person on duty halts.
The team finds a button that stays disabled in one language. They have two choices: repair it and release version 41, or release the old code as version 41. The repair needs a day of testing, so they send out the old code first. They check that it can open the database that version 40 left behind.
The cost was 3,000 people for a day. With a release to everyone, it would've been several hundred thousand.
part: Common mistakes
- **Going on because it's been quiet.** With 40 sessions, silence means nothing. Wait for enough people, and for at least one full day, since evenings differ from mornings.
- **Releasing on Friday afternoon.** The numbers arrive when nobody's looking. Release when the people who can stop it are at work.
- **Putting old code over a new database.** The old app may not understand the new tables and crash at the start. Test this path before you need it.
- **Leaving a halted release alone.** Those people still have the broken version. Halting stops the spread, and only a new version heals.
ai: It writes a release script that goes to 100%. It has never waited two days for a store review with a crash in the wild.
do: See for yourself that there's no way back. You need an emulator and your Flutter app. Replace `com.example.wallet` with its name.
1. Build and install build number 11:
``` In a terminal
flutter build apk --debug --build-number=11
adb install -r \
  build/app/outputs/flutter-apk/app-debug.apk
```
2. Repeat it with `--build-number=10`. The installation fails with `INSTALL_FAILED_VERSION_DOWNGRADE`. This is your "rollback".
3. Repeat it with `--build-number=12`, without changing any code. It works, and your data is still there. That's what going back really looks like.
4. Check it:
``` In a terminal
adb shell dumpsys package com.example.wallet \
  | grep versionCode
```
5. Now fill in this plan for your app:
``` Release plan
Steps: 1%, 5%, 20%, 50%, 100%
Wait at each step: ...
Stop if: ... falls or rises by ...
Counted after at least: ... sessions
Who halts, and who replaces them: ...
Then: flag off, or old code with a higher number
```
q: At 5%, the crash rate is the same as before. Is it safe to go on?
a: Only if enough people did the important things. Look at the number of sessions, and at payments and logins, not only at crashes. A broken Pay button doesn't crash, so the crash rate can't show it.
Also ask who these people are. On Apple's side they're the ones with automatic updates, and on both systems the quick ones come first. A rare phone or an old system may not be among them yet. That's why you go up in steps and look again at each one.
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
part: Two decisions in one button
Without flags, releasing means two things at once: the code reaches the phones, and people start to use it. If the new payment flow fails, you need a new version, a store review, and users who update. [[mrelease|You can't roll back a phone]].
A **feature flag** splits this. Both flows are in the app. A value from your server decides which one runs. A flag that exists to switch off something dangerous is called a **kill switch**.
part: How the app gets its answer
The app asks the flag server for its values, usually at the start. That request takes time and may fail, so the app never waits for it. It uses the best answer it has:
1. the last answer, stored on the phone
2. if there's none, a **default** written in the code
``` Dart
bool useNewPayment(SharedPreferences prefs) =>
    prefs.getBool('new_payment') ?? false;
```
`getBool` returns the stored answer, or nothing if the app never got one. Then `?? false` picks the old, known flow. The default has to be the harmless choice, because it's used when you can't reach the phone.
For "5% of users", the server turns the user's ID and the flag's name into a number from 0 to 99. Everyone below 5 gets the feature. The same person always gets the same number, so the feature doesn't come and go. When you raise it to 20, the first 5% stay in.
quiz: The app starts for the first time, and the flag server can't be reached. Which payment flow runs?
- The new one, so that everyone gets it :: The default is used when you can't reach the phone. So it must be the harmless choice.
* The old one, from the default in the code :: No stored answer and no server leaves only the default: the old, known flow.
- None, until the server answers :: The app never waits for a flag. It must work without the server.
part: When does a change count?
If the value changes while someone's paying, the screen mustn't jump to another flow. Read the flag **once**, when the task begins, and keep it until the task ends.
A kill switch pulls in the other direction: you want it to work soon. So ask again when the app returns to the foreground, and use the new answer for the next payment. For real danger, the **server** must also refuse the new flow. It's the only place that you control at once.
film: Pulling the switch
F icon:server 36,2 28x36 Flags: on
a box 2,46 28x50 Phone A
b box 36,46 28x50 Phone B
c box 70,46 28x50 Phone C
x chip 5,66 22x18 new
y chip 39,66 22x18 new
z chip 73,66 22x18 new
> F hot; x hot; y hot; z hot :: Three phones use the new payment flow. The flag is on.
> x bad; y bad; z bad :: Payments in the new flow start to fail.
> F bad "Flags: off"; x plain; y plain; z plain :: You switch the flag off. The phones don't know it yet.
> x good "old" :: Phone A opens the app again, asks, and returns to the old flow.
> y hot "paying" :: Phone B is in the middle of a payment. It finishes that one, and asks before the next.
> y good "old"; z bad "offline" :: Phone C is in a tunnel and keeps its last answer. When it's back, the server must refuse the new flow.
quiz: You switch off the new flow while someone is paying with it. What does their screen do?
- It jumps to the old flow at once. :: A screen mustn't change under someone's finger.
- It closes. :: Then they wouldn't know what happened to their money.
* It finishes the payment as it began. :: The flag is read once per task. In real danger, the server refuses the new flow.
part: Flags have a price
Each flag has two positions. Two flags give four versions of your app, and ten give 1,024. Nobody tests them all.
So a flag needs an **owner** and an **end date** on the day it's born. When the feature is on for everyone and stays calm, delete the flag and the old code. A few kill switches may live longer. Test their "off" position regularly, or it won't work on the day you need it.
part: A worked example
The wallet gets a new payment flow. It ships switched off in version 40.
- **Monday:** on for the team. They find a wrong text.
- **Wednesday:** on for 1%. Finished payments stay at 96 of 100.
- **Thursday:** on for 5%. The value falls to 88. Someone switches the flag off after eight minutes.
- **After that:** most active phones are back on the old flow at their next start. For the rest, the server answers "please use the old flow", and the app understands this answer because it was planned.
The cause was a missing field for old accounts. The server gets fixed, and the flag goes up again, with **no app release**. Two weeks after 100%, the old flow is deleted. The days and numbers are examples.
part: Common mistakes
- **Waiting for the flags at the start.** On a bad network the app shows an empty screen. Start with the stored answer and fetch in the background.
- **Using a flag for something secret.** The code is in the app, and people can read it there. An unannounced feature isn't hidden by a flag.
- **Checking the flag in twenty places.** One of them gets forgotten, and half a feature stays on. Ask once, at the entrance.
ai: It adds a flag and never a date for removing it. After a year, nobody dares to touch any of them.
do: Build the smallest flag system there is. You need an emulator, a Flutter app and the packages `http` and `shared_preferences`.
1. In an empty folder, create the answer and serve it:
``` In a terminal
echo '{"new_payment": true}' > flags.json
python3 -m http.server 8000
```
2. Add this function. `10.0.2.2` is your computer, seen from the Android emulator:
``` Dart
Future<void> refreshFlags(SharedPreferences p) async {
  try {
    final r = await http
        .get(Uri.parse('http://10.0.2.2:8000/flags.json'))
        .timeout(const Duration(seconds: 3));
    if (r.statusCode != 200) return;
    final on = jsonDecode(r.body)['new_payment'];
    if (on is bool) await p.setBool('new_payment', on);
  } catch (_) {
    // Keep the last answer.
  }
}
```
3. Call it at the start without `await`, and show "new" or "old" with `useNewPayment` from above. The first start shows "old", the default. The second shows "new", the stored answer.
4. Change the file to `false`. Count how many starts it takes until you see "old". That's the delay of your kill switch.
5. Stop the server and start the app again. It must open normally with its last answer.
q: Is a flag a security check?
a: No. The code of the feature is in the app, and the owner of the phone controls the app. They can change the stored value or call your server directly.
A flag may hide a button. Whether someone may use the feature is decided by the server with each request, because that's the only place they can't change.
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
part: Your server talks to the past
A website has one version: the one you put on the server today. An app has as many versions as people have left on their phones. Updates may be switched off, the storage may be full, or the phone is too old for your new version.
Each of those apps was written against the server of **its own day**. It knows the field names of that day and nothing that came later. You can't change its code any more. You can only change what the server says to it.
**Backward compatible** means that a change on the server leaves old apps working.
part: Which changes are safe
- **Adding a field to an answer** is safe if the old app ignores what it doesn't know. Most JSON code does, but check yours.
- **Removing or renaming a field** breaks each app that reads it.
- **Changing the meaning** is the worst. If `amount` was in whole units and is now in cents, nothing crashes, and every number is wrong.
- **Adding a new value** to a known field is risky. If `status` could be `paid` or `failed`, an old app may crash on `refunded`. An app should have a case for "unknown" from the first day.
- **Requiring a new field in a request** breaks old apps, because they never send it. Make it optional and choose a sensible value on the server.
When you need a new shape, use **expand and contract**. First the server offers the old and the new field side by side. Then new app versions read the new one. You remove the old field only when almost nobody reads it any more, and that may take years.
film: A small rename
S icon:server 34,2 32x36 Server
a box 2,46 44x50 App from last year
b box 54,46 44x50 App from today
x chip 8,72 32x18 balance: 500
y chip 60,72 32x18 funds: 500
> S hot "balance"; y plain "balance: 500" :: The server sends a field called balance. Both apps read it.
> S hot "funds"; y good "funds: 500" :: Someone renames it to funds. Today's app was changed on the same day, and its tests pass.
> x bad "crash" :: Last year's app still looks for balance. It finds nothing and crashes. You can't change that app.
> S good "both fields"; x good "balance: 500" :: The repair happens on the server. It sends both names, and each app finds the one it knows.
> S plain "both fields"; x plain; y plain :: The old name stays until almost nobody reads it. The server carries the past, because phones can't.
quiz: Which change on the server is safe for old apps?
* Adding a new field to an answer :: Old apps ignore what they don't know. Most JSON code does, but check yours.
- Renaming a field :: Every old app still reads the old name and finds nothing.
- Sending `amount` in cents from now on :: The worst kind. Nothing crashes, and every number is wrong.
part: The door you need from day one
Some day you'll have to say "this version can't go on". That works only if the old app **understands the message**, so the code for it must already be there.
With each request, the app sends its platform and its **build number**. The server compares that with the lowest number it supports. If the app is too old, it sends a fixed error code, such as `app_too_old`. The app then shows a screen with one sentence and a button to the store.
Compare build numbers as numbers. As text, version "9" is larger than "10", because the first characters are compared.
Android also has **in-app updates** from Google Play. The flexible kind downloads while people go on using the app. The immediate kind covers the screen while it updates. The person can still cancel it, so your app must decide what happens then.
quiz: When do you build the screen that says "this version is too old"?
- When the first version gets too old :: That version is already out there, and you can't add anything to it.
* In the very first version :: An old app can only show what it was built with.
- Never, because the store updates everyone :: Updates may be switched off, or the phone is full or too old.
part: A worked example
The wallet wants to send amounts in cents, as `amount_minor`. Until now it was `amount`, with a decimal point. The numbers are examples.
1. The server sends both fields: `"amount": 12.5, "amount_minor": 1250`.
2. Version 41 reads `amount_minor`. If it's missing, it uses `amount`.
3. The server counts requests by build number. After three months, 11% still come from apps before version 41.
4. The team leaves the old field in.
5. A year later it's 0.6%. These people see a hint: "Please update. This version works until the end of next month." After that, the server raises the lowest supported build number.
6. Then the old field is removed.
A few phones can't install version 41, because their system is too old. They get another text that says so and names another way to reach their money, such as the website.
part: Common mistakes
- **Testing only new with new.** The new app and the new server fit together, so everything passes. Also run the last few released versions against the new server.
- **Blocking when the check fails.** If the version check can't reach the server, let people in. Otherwise a small outage locks out everyone.
- **Forgetting data that's waiting on the phone.** A forced update may leave unsent payments behind. Send them first, or make sure the new version can read them.
ai: It changes the server and the app in the same change, and all tests pass. In the real world, only the server is new.
do: Break an old app and repair it, all in one file. Open dartpad.dev.
1. Paste this and run it:
``` Dart
num oldApp(Map<String, dynamic> j) =>
    j['balance'] as num;
num newApp(Map<String, dynamic> j) =>
    (j['funds'] ?? j['balance']) as num;

void main() {
  final answers = [
    {'balance': 500},
    {'funds': 500},
    {'balance': 500, 'funds': 500},
  ];
  for (final j in answers) {
    for (final app in [oldApp, newApp]) {
      try { print('$j -> ${app(j)}'); }
      catch (e) { print('$j -> CRASH'); }
    }
  }
}
```
2. Read the output. Only the second answer crashes, and only in the old app. That was the "small rename".
3. Now do it for real. Save three answers of your server as files, and run the parsing code of an older release against them in a test. Keep this test, and add each new answer to it.
q: When is it right to force people to update?
a: When going on would hurt them: a security hole, lost money, a server that can't serve them any more. Not for a new design, because a forced update takes the app away at the moment when someone needs it.
Tell them early, first as advice, then as a must. And remember that some phones can't install the new version, so those people need another way.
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
part: Three ways to end badly
A **crash** is an error that nobody handled. The system ends the [[mproc|process]], and the app disappears from the screen. In Flutter there's a difference: an unhandled Dart error usually leaves the process alive, and the user sees a broken or frozen screen. An error in native code ends the app.
A **hang** means that the main thread is busy and can't react. Android calls it **ANR**, "application not responding", for example when a touch gets no reaction within five seconds. iOS has no such dialog for the user, but it ends apps that take too long to start.
An **end by the system** happens when memory runs out. None of your code fails, so there's often no crash report. The user only sees that the app closed by itself.
part: From addresses to names
When an app crashes, a crash tool saves the **stack trace**: the list of functions that were running, with the newest on top. It sends the report at the next start.
But a release build contains no function names. They were removed to make the app smaller and harder to read. The trace says something like "address 0x1a2f40".
**Symbols** are the dictionary from addresses to names and lines. The build tool creates them, and each build has its own. On iOS they're in a **dSYM** file. Android has a mapping file for Kotlin and Java, and symbol files for native code. Flutter writes them with `--split-debug-info`. If you lose the dictionary of a build, its reports stay unreadable.
film: A report becomes readable
P icon:smartphone 2,4 28x36 Phone
~r chip 34,8 30x18 0x1a2f40
D box 2,50 44x46 Symbol store
o fill 8,64 32x12 build 40
n fill 8,80 32x12 build 41
~h box 52,50 46x46 Report
~l chip 58,68 34x20 pay.dart line 88
> P bad "crash" :: The app crashes on a phone somewhere. It's a release build, so it knows no function names.
> P plain "Phone"; r show hot :: At the next start it sends the report. All it contains is an address and the number of its build, 41.
> r 58,68 hot; h show; o bad :: With the dictionary of build 40, the address would lead to a wrong line. Each build has its own.
> o dim; n good; r hide; l show good :: The dictionary of build 41 fits. The address becomes a file and a line.
> D hot; l good :: So store the symbols with every build. You can't create them later from the installed app.
quiz: A crash report shows only addresses such as `0x1a2f40`. What's missing?
- The last breadcrumbs before it :: They tell you what happened before. They don't turn addresses into names.
- A newer phone :: The phone has nothing to do with it. A release build contains no function names.
* The symbols of that build :: They're the dictionary from addresses to names, and each build has its own.
part: From one report to a cause
The line tells you **where** it broke, and rarely **why**. For that you need what happened before.
**Breadcrumbs** are short notes that the app keeps while it runs: "opened send screen", "went offline", "tapped pay". The report brings the last ones along. Never write names, amounts or tokens into them, because reports go to another company's server.
Then look at **what the reports share**. A tool puts crashes with the same trace into one **group**. In that group, compare app version, system version, phone model and free memory. If 95% are on one system version, that's your first clue.
Sort groups by the number of **people**. One phone that crashes 400 times is one unhappy person. 300 phones that crash once are 300.
quiz: Crash A happened 400 times on one phone. Crash B happened once on 300 phones. Which do you look at first?
- Crash A, because it happens more often :: It's one unhappy person.
* Crash B, because it hits more people :: Sort by the number of people, not by the number of crashes.
- The newer one :: The date doesn't tell you how many people have the problem.
part: A worked example
Version 41 is at 5%. A new group appears: 220 people, "null value in `ReceiptPage`". The numbers are examples.
- **Since when?** Only version 41. So the rollout is halted.
- **Who?** All phones, all system versions. So it isn't the hardware.
- **What did they do?** The breadcrumbs of 9 in 10 say: "app in background", "app started", "opened receipt".
That's the pattern. The system had ended the app in the background. After the return, the receipt page opened again, but its payment had lived only in memory. It's the case from [[mdeath|process death]].
A quick repair would be a check for null, and then people see an empty receipt. The right one saves the payment's ID and loads the payment again. The team repeats the steps on an emulator, sees the crash, repairs it, and sees that it's gone.
part: Common mistakes
- **Catching everything.** The number of crashes falls and the bug stays. Catch only errors that you can answer, and report the rest.
- **Collecting only one kind of error.** In Flutter, set `FlutterError.onError` and `PlatformDispatcher.instance.onError`, and also use a tool that sees native crashes.
- **Trusting the crash rate alone.** Hangs and ends by the system aren't in it. Look at those numbers separately.
ai: It wraps the crashing line in a catch-all. The crash is gone from the report, and the user looks at an empty screen.
do: Crash your own app and read the trace, on an emulator with Android 11 or later. Replace `com.example.wallet` with your app's name.
1. Put this behind a button:
``` Dart
onPressed: () => Future(
  () => throw StateError('test crash')),
```
2. Build a release version and keep the symbols:
``` In a terminal
flutter build apk --release --obfuscate \
  --split-debug-info=symbols
adb install -r \
  build/app/outputs/flutter-apk/app-release.apk
```
3. Start the app, press the button, and save the trace:
``` In a terminal
adb logcat -d -v raw -s flutter > trace.txt
```
Open `trace.txt`. You see your error and addresses, but no function names.
4. Translate it. Use the `x64` file if your emulator runs on an Intel or AMD computer:
``` In a terminal
flutter symbolize -i trace.txt \
  -d symbols/app.android-arm64.symbols
```
Now the trace names your file and line. Some 3.47 versions of Flutter stop with `Cannot locate isolate instructions section`. Then use Dart's own decoder:
``` In a terminal
dart pub global activate native_stack_traces
dart pub global run native_stack_traces:decode \
  translate -i trace.txt \
  -d symbols/app.android-arm64.symbols
```
5. Force a real crash, and ask the system why your app ended:
``` In a terminal
adb shell am crash com.example.wallet
adb shell dumpsys activity exit-info \
  com.example.wallet
```
Each entry has a reason, such as a crash, an ANR or low memory. Your app can read the same list with `getHistoricalProcessExitReasons`. So the quiet ends leave a trace after all, if you ask for it.
q: The top crash is in a system library, and your code isn't in the trace. What do you do?
a: Look at what the reports have in common: phone, system version, screen, last breadcrumb, free memory.
The trace shows the moment when it broke, and the cause is often earlier. Your code may have closed something twice or passed on a bad value, and the system library stumbled over it later. The pattern leads you to that earlier moment.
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
part: Your desk isn't the world
A trace from your own phone answers "why is this slow?". It can't answer "how many people have this problem?". Your phone is probably fast, charged, on Wi-Fi and has free storage.
So there are two kinds of measuring. In the **lab**, you repeat one case on one phone to find a cause. In the **field**, the app measures itself on real phones and sends a few numbers. The field tells you what to work on, and the lab tells you how to repair it.
quiz: You want to know how many people have a slow start. Where do you measure?
- On your own phone :: It's probably fast, charged and on Wi-Fi. That tells you why, not how many.
* On your users' phones :: That's the field. It tells you what to work on, and the lab tells you how to repair it.
- In an emulator :: It runs on your computer, and that's even further away from them.
part: Why the average lies
Put ten app starts in order, in seconds: 0.8, 0.8, 0.9, 0.9, 1.0, 1.0, 1.1, 1.2, 3.1, 5.0.
The **average** is 1.58. Nobody in this list had a start like that: eight were faster, and two were much slower.
A **percentile** describes a place in the ordered list. The **median**, or 50th percentile, is the middle: 1.0. The **90th percentile** is the value that nine of ten starts don't exceed: 3.1. So one in ten waits longer than that.
The median tells you about a normal day. The 90th and 95th tell you about the people with a bad one.
film: The average gets better
t text 2,2 60x11 five people start the app
a fill 2,16 8x11 
b fill 2,30 9x11 
c fill 2,44 10x11 
d fill 2,58 11x11 
e fill 2,72 62x11 6.2 s
~v chip 58,16 40x18 average 2.0 s
> a good; b good; c good; d good; e bad :: Each bar is one person's wait. Four wait about a second. The fifth waits 6.2 seconds.
> v show hot :: The average is 2 seconds. That's true for none of the five.
> a 5x11; b 5x11; c 6x11; d 7x11; v plain :: You add a cache that keeps more in memory. The four fast phones get even faster.
> e 72x11 bad "7.2 s" :: The fifth phone has little memory. The cache makes it slower.
> v good "average 1.9 s" :: The average got better, so the report says "improved". The person who already waited longest now waits longer.
> v dim; e hot :: That's why you look at the slow end separately. The average hides it.
quiz: The 90th percentile of your start time is 3.1 seconds. What does that mean?
- The average start takes 3.1 seconds. :: The average is another number, and it can describe a start that nobody had.
- Nine in ten people wait 3.1 seconds. :: It's the other way round: nine in ten starts take 3.1 seconds or less.
* One start in ten takes longer than that. :: That's the slow tail, where people leave without telling you.
part: What to measure, and how
Choose moments that a person would notice. A **cold start** runs from the tap on the icon to the first useful screen, when no process existed before. "Pay" runs from the tap to the result. Write down exactly where each clock starts and stops, or two versions can't be compared.
In your code, use a clock that only counts forward, such as Dart's `Stopwatch`. The normal time of day can jump when the phone corrects it.
Send each number with a few facts: app version, system version, a memory class, the kind of network. These let you split the list later. Don't send anything about the person.
part: What the stores already know
You get some numbers without writing code. **Android vitals** in the Play Console shows crashes, ANRs, slow starts and more, from people who agreed to share them. On iOS, Xcode's **Organizer** shows launch time, hangs and memory.
Google Play has **bad behaviour thresholds**. Overall it's 1.09% of daily users with a crash they notice, and 0.47% with an ANR. For a single phone model, it's 8% each. Play uses the last 28 days for this. Above the limit, your app may be shown less, or its page may carry a warning.
part: A worked example
The wallet's new version keeps more pictures in memory. The start times are examples:
- **Median:** 1,000 ms before, 800 ms now.
- **95th percentile:** 4,200 ms before, 5,600 ms now.
The team splits the numbers by memory. On phones with 6 GB or more, everything is faster. On phones with 3 GB or less, the start got 1.4 seconds slower.
The question for the lab is now small: why is it slow on a phone with 3 GB? They run a trace on an emulator with that much memory. The app loads the whole cache at the start, and the system is busy making room.
They load the cache after the first screen and keep it smaller on such phones. In the next version, the 95th percentile falls to 3,600 ms, and the median stays at 800.
part: Common mistakes
- **Calculating the average of percentiles.** The 95th percentile of Monday and that of Tuesday don't add up to that of both days. Go back to the single values, or to counts per range.
- **Leaving out those who gave up.** If someone closes the app after eight seconds, "finished start" is never sent. Count started and finished separately.
- **Comparing the first day of a version.** Quick updaters often have newer phones. Compare the same phone classes.
ai: It gives you code that logs a time. Which time matters to people is your decision.
do: Measure 20 cold starts of your own app on an emulator. Install a release or profile build, and replace the name.
1. Run this in a terminal. `-S` ends the app first, and `-W` waits for the start:
``` In a terminal
for i in $(seq 1 20); do
  adb shell am start -S -W \
    -n com.example.wallet/.MainActivity \
    | grep TotalTime
done | awk '{print $2}' | sort -n > starts.txt
```
2. Look at the list, from fastest to slowest, with `cat starts.txt`. The numbers are milliseconds until the app draws its first frame. If that's only a loading screen, your real first screen comes later.
3. Read the median and the 95th percentile. In 20 ordered values, they're about lines 10 and 19:
``` In a terminal
sed -n '10p;19p' starts.txt
awk '{s+=$1} END {print s/NR}' starts.txt
```
Last comes the average.
4. Create a second emulator with 2 GB of memory and repeat it. The gap between the two lists is what an average over all phones would hide.
q: The median start gets better and the 95th percentile gets worse. Did you improve it?
a: For most people, a little. For those who already had the worst, you made it worse. The median looks only at the middle of the list, so it can't see what happens at the end.
Find out what the slow ones have in common by splitting the numbers. Often it's old phones, where your new cache doesn't fit into memory. Then repair it for them, and keep the gain for the others.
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
part: The laptop that knows too much
Think about what's on the computer that makes your releases. The signing key. A certain version of the build tools. A file with settings that was never saved with the code. A person who remembers to raise the version number.
If any of these is missing, there's no release. If one is **different**, it's worse: there is a release, and it isn't what you tested.
A **pipeline** is a list of steps that a server runs for you, always the same and always from a fresh copy of the code. **Continuous integration** (CI) is the first half: every change is joined with the others and checked at once. **Continuous delivery** (CD) is the second half: the result is always ready to go out.
part: Same input, same app
Your code is only a part of the input. The build tools, the libraries and the settings go into the app too. If your project says "any version from 2.1 up", then the library's author decides what's in your next release.
So write down everything exactly. Package managers do this with a **lock file**: it lists the exact version of every library, including those that your libraries use. In Flutter it's `pubspec.lock`. Save it with the code, and fix the version of Flutter itself as well.
Then **build once**. The file that your testers used is the file that goes to the store. If you build again for "the real release", you ship something that nobody has tried.
film: Same code, another app
C box 2,4 28x42 Code
c chip 5,20 22x18 commit 8f2
T box 36,4 28x42 Testers
~t chip 39,20 22x18 build 41
S box 70,4 28x42 Store
~s chip 73,20 22x18 build 42
L icon:box 28,56 44x36 library 2.1
> c hot; t show hot :: The server takes commit 8f2 and the newest library, 2.1. The testers get build 41.
> c plain; t good :: They use it for a day and find nothing. This build is good.
> L bad "library 2.2" :: Overnight, the library's author publishes 2.2. Your code didn't change.
> c hot; s show bad :: For the store, someone builds the same commit again. It takes in 2.2. Build 42 is another app, and nobody has tested it.
> L plain "2.1, locked"; c plain; s good "build 41" :: The cure has two parts. The lock file keeps 2.1, and the tested file itself moves on to the store.
part: Cheap checks first
Every step costs waiting time, and people stop reading results that come too late. So put the fast steps that catch the most at the front.
1. **On every change:** the analyzer and the unit tests. They need a few minutes and no phone.
2. **After joining the changes:** the build and the signature.
3. **On that build:** the most important journeys on real devices or emulators.
4. **Then people:** the team, then a small share of the users, as in [[mrelease|releasing in steps]].
Phones make this harder than web pages. Building for iOS needs a Mac, so you rent one or keep one. And the store's review sits between you and your users, so a mistake that slips through can't be taken back in a minute.
part: The key nobody holds
[[msign|Signing]] proves that the app is yours. The key for it shouldn't be on anybody's laptop, and never in the repository. Keep it in the build service's store for secrets, which hands it to the signing step only.
Give it to that step alone. Code from an unknown contributor also runs in your pipeline when it's tested, and a line in a test can print every secret that the step can see. So the steps that check proposals get no secrets at all.
part: A worked example
A wallet's payment button stops working for one bank. In this example, the fix is one line.
- A developer pushes it. After 4 minutes, the analyzer and 900 unit tests are green.
- A colleague approves. The server builds and signs version 5.3.1 with build number 1207.
- Ten journeys run on an emulator, one of them with that bank.
- The file goes to the testers. One of them pays with the bank and confirms.
- **The same file** goes to the store, first to 1% of the users.
Nobody typed a version number, and nobody asked who has the key.
part: Common mistakes
- **Running failed tests again until they're green.** The pipeline then says nothing. Take the unreliable test out and repair it.
- **Doing one step by hand.** "Just raise the number before you start" is the step that gets forgotten. Let the server count.
- **Keeping the pipeline outside the code.** Settings clicked together on a web page can't be reviewed or restored. Save them as a file in the repository.
ai: It writes the pipeline file quickly. It also copies versions that nobody fixed, so the same code gives a different app next month.
do: Test whether your release depends on your laptop. Replace the address with your repository.
1. Get a fresh copy in an empty folder, not your usual one:
``` In a terminal
git clone https://example.com/wallet.git fresh
cd fresh
```
2. Install exactly what the lock file says. If the lock file is missing or doesn't match, this fails, and that's your first finding:
``` In a terminal
flutter pub get --enforce-lockfile
```
3. Run the cheap checks, then the build:
``` In a terminal
flutter analyze && flutter test
flutter build appbundle --build-number=1207
```
4. Write down every place where you got stuck: a missing settings file, a missing key, a step you know by heart.
5. Turn the commands above into the first pipeline file of your build service, and fix your list from top to bottom.
You're done when a colleague gets through steps 1 to 3 without asking you.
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
part: A gate that isn't yours
On the web, you put a new page on your server and everybody has it. On a phone, a company checks your app first, and you've agreed to its rules. You can be right, on time and tested, and still not ship.
part: What review looks at
Review is a mixture of automatic checks and people. The reviewer opens your app like a stranger. They have no account, no invitation and no local bank.
- **Can they get in?** Apple asks for a working test account or a full demo mode, and for servers that are switched on.
- **Does it do what you say?** The description, the pictures and the privacy answers must match the app.
- **Does it ask for too much?** Each permission needs a reason that a user understands.
Apple says that most submissions are reviewed within one or two days. Google says that it can take up to seven days, or longer in special cases.
part: The rules that shape your design
A few rules reach deep into your architecture. Know them **before** you design.
- **Code.** An iOS app may not download code that changes its features. On Google Play, an app may not update itself around the store, or download program files such as `.dex` or `.so`. Text, prices and pictures from your server are fine.
- **Payments.** Digital goods used inside the app, such as extra levels, usually go through the store's payment system, and the store takes a share. Physical goods and services in the real world don't. Exceptions differ by country, so read the current page.
- **Accounts.** If people can create an account in the app, they must be able to delete it in the app. Google Play also wants a web page for it, for people who already removed the app. That means a real deletion process on your server.
- **Target version.** Each August, Google Play raises the Android version that updates must be **built for**. Apps that fall far behind can't be found by new users on newer phones. Put this work into every year's plan.
film: The code arrives before the date
A box 2,4 96x42 Plan A: submit just in time
a chip 6,22 26x18 new version
~r chip 37,22 26x18 rejected
c chip 68,22 26x18 campaign
B box 2,54 96x42 Plan B: submit early, switched off
b chip 6,72 26x18 new version
~f chip 37,72 26x18 flag: off
d chip 68,72 26x18 campaign
> a hot; b hot :: Two teams want the same feature ready for a campaign. Team A submits two days before. Team B submitted weeks ago, with the feature switched off.
> a plain; b plain; r show bad; f show :: Both had a question from review. Team B had time to answer it. Team A gets its "no" now.
> c bad "no feature" :: The campaign starts. Team A's users see the advertisement and look for a feature that isn't there.
> f good "flag: on"; d good :: Team B changes one value on its server. The code was already on the phones.
> r dim; a dim :: Review takes as long as it takes. Tie your date to a switch that you own, not to somebody else's decision.
part: Separate shipping from starting
The pictures show the most useful habit here. **Shipping** puts the code on phones. **Starting** lets people use it. A [[mflag|feature flag]] separates the two, and then a rejection costs you nothing but some work.
Be open about it. A flag that hides something from the reviewer breaks the rules, and it can cost you the account. Write in the review notes what's switched off, and how to see it.
part: A worked example
A wallet wants to sell a "gold" membership with special icons, and to add bus tickets.
- **Bus tickets** are a service in the real world. They're paid with the wallet's own payment.
- **Gold icons** are digital and used inside the app. They need the store's payment system, unless a rule for that country says otherwise.
- **The price list** comes from the server, because it's content.
- **The ticket screen** is new code. It goes into the next version behind a flag.
part: Common mistakes
- **Sending the reviewer a code by text message.** They can't receive it. Provide a test account that skips this step, with only test data in it.
- **Arguing before reading.** A rejection names the rule. Read that rule, answer the point, and appeal if you still think it's wrong.
- **Forgetting the libraries.** An advertising library that collects data counts as **you** collecting data. Your privacy answers must include it.
- **Trusting a summary.** Blog posts, and AI, describe the rules of some past year. The store's own page is the only one that counts.
ai: It knows last year's rules. Read the page itself, and look at its date.
do: Check your own app before a reviewer does.
1. Find the Android version you build for. Install your app on an emulator and run this with its name:
``` In a terminal
adb shell dumpsys package com.example.wallet | grep targetSdk
```
You'll see something like `targetSdk=36`. Compare it with Google's page in the sources below. If yours is lower than the number there, your next update will be refused.
2. Delete the app, install it again, and use only what you'd give the reviewer. Can you reach every main feature?
3. Create an account in the app, then delete it. Count the taps. If the way ends in "write us an email", that's a finding.
4. List each permission, and write one sentence that says why a user would agree. No sentence means no permission.
5. Open Apple's guidelines and search the page for "2.1", "2.5.2", "3.1.1" and "5.1.1". Those are completeness, downloaded code, payments and data. Write one line for each: how does your app follow it?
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
part: Start with the question
It's easy to record every tap. A year later you have 400 kinds of events, and nobody knows what `btn_click_2` meant.
Go the other way. Write the question first: "How many people give up after a failed payment?" Then ask which moments would answer it. Here it's three: payment started, payment failed, payment confirmed. An **event** is the record of one such moment: a name, a time, and a few facts, such as "second try".
Leave out names, phone numbers and message texts. You don't need them to count, and what you never collected can't leak.
part: Events arrive late, twice and out of order
A phone is often offline, so the app writes events to a small queue on the disk and sends them in groups. That's kind to the battery, and it has three effects:
- **Late.** Monday's payment may arrive on Wednesday. So each event carries the time it **happened**, and the report uses that one. Yesterday's numbers can still grow.
- **Twice.** If the server's answer gets lost, the app sends the group again. So each event has its own id, and the server counts each id once.
- **Wrong clocks.** Some phones have the wrong time. Send the phone's current time with each group too, so the server can see the difference and correct it.
Money is never counted from events. Phones can lose or fake them. The server's own records are the truth, and events explain the behaviour around them.
part: Why you need two groups at once
You release a new sign-up screen, and sign-ups rise by 10%. Was it the screen? It could be a holiday or good weather.
An **experiment**, or A/B test, removes these doubts. Chance puts each person in group A, with the old screen, or in group B, with the new one. Both groups live through the same weather. What's still different at the end comes from the screen, or from chance.
Chance is the hard part. Two groups with the **same** screen never show exactly the same number.
film: Two groups, the same screen
A box 2,4 96x28 Group A
a fill 8,18 40x11 5.0%
B box 2,36 96x28 Group B
b fill 8,50 40x11 5.0%
D chip 2,74 28x14 day 0
V chip 38,74 58x14 no difference
> A hot; B hot :: A small trick: both groups see exactly the same screen. Any difference must be chance.
> A plain; B plain; b 56x11 hot "7.0%"; D "day 2"; V bad "B wins?" :: After two days, B looks much better. Someone wants to stop here and ship it.
> b 36x11 plain "4.5%"; a 45x11 hot "5.6%"; D "day 5"; V bad "A wins?" :: Three days later, it's the other way round. With few people, the numbers jump about.
> a 41x11 plain "5.1%"; b 40x11 "5.0%"; D "day 14"; V good "no difference" :: With many people, the jumping calms down, and the truth shows: there's no difference.
> V hot "decide on day 14" :: If you stop on the first day that looks good, you'll find winners that don't exist. Fix the last day before you start.
part: Decide before you look
Write down three things before the first person sees version B:
1. **One main number**, such as finished sign-ups. Add one or two that must not get worse, such as payments after a week.
2. **The smallest difference that matters.** Would you keep the new screen for 0.1% more? If not, don't search for that.
3. **How many people you need.** The smaller the difference, the more people.
For the third one there's a well-known rule of thumb for the size of each group: `16 × p × (1 − p) ÷ d²`. Here `p` is today's rate, and `d` is the difference you want to see.
part: A worked example
Today 5% of visitors sign up. The team would keep the new screen if it reached 6%.
So `p` is 0.05 and `d` is 0.01. The rule gives 16 × 0.05 × 0.95 ÷ 0.0001 = **7,600 people per group**.
The app has about 1,100 new visitors a day, 550 per group. 7,600 ÷ 550 is almost 14 days. That's also two full weeks, so each weekday counts equally.
Half the difference would need **four times** the people.
part: Common mistakes
- **Looking at twenty numbers.** By chance, about one in twenty will look special. Only the number you chose before counts. The others are ideas for the next test.
- **Counting everybody.** People who never reached the changed screen only add noise.
- **Changing groups.** If a person sees A today and B tomorrow, you measure confusion. Compute the group from the user's id, so it stays the same.
ai: It finds a pattern in any numbers you give it. Ask how many patterns it looked at before it found this one.
do: See how checking early fools you. You only need Python. Both groups in this script have the same 5% rate, so every "winner" is false.
1. Save this as `ab.py`:
``` Python
import random
def test(peek, days=14, people=500, p=0.05):
    a = b = n = 0
    for day in range(1, days + 1):
        a += sum(random.random() < p for _ in range(people))
        b += sum(random.random() < p for _ in range(people))
        n += people
        r = (a + b) / (2 * n)
        z = abs(a - b) / (2 * n * r * (1 - r)) ** 0.5
        if z > 1.96 and (peek or day == days):
            return True
    return False
for peek in (False, True):
    print(peek, sum(test(peek) for _ in range(2000)) / 2000)
```
2. Run `python3 ab.py`. `z` says how unusual the difference is, and 1.96 is the usual limit.
3. The first line, `False`, looks only on day 14. It's wrong in about 5% of the tests. The second line looks every day and stops at the first "win". It's wrong in about 20%.
The limit is the same. Only the impatience is different.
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
