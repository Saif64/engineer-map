== mmodel | 4 | The phone belongs to the attacker
what: On a server, you own the machine. On a phone, **someone else does**, and sometimes that someone is attacking you. They can open your app, change it, watch its traffic and lie to it.
So sort your worries by who holds the phone:
- **The owner attacks you:** cheating, free money, copying your API.
- **A thief or a partner holds it:** what can they see and do?
- **Another app on it** is hostile.
- **The network** is hostile.
Each has different answers. For the first one, only **the server** helps.
know: You decide things in the app all day: is the button active, is the limit reached. To an attacker those are suggestions.
ai: Asked for security, it adds root detection and hides strings. Ask which of the four attackers each measure stops.
do: Draw your wallet app with every place where data rests or moves. For each of the four attackers, write the worst thing they can do. Choose the top three.
q: "Our app checks the daily limit before sending." Whom does this protect?
a: Honest people from a surprise. It doesn't stop the owner of the phone, who can send the request without your app. The limit has to be checked on the server. The one in the app is a courtesy.
got: For any protection you can say which attacker it stops, and which it doesn't.
ref: OWASP MASVS: the mobile security standard | https://mas.owasp.org/MASVS/
ref: OWASP mobile top 10 | https://owasp.org/www-project-mobile-top-10/
arch: O Owner_of_the_phone venetian-mask 0,0; T Thief user 2,0; A Your_app smartphone 1,1; X Hostile_app bug 0,2; N Network wifi 2,1; S Your_server server 2,2
O!A changes the app :: They own the machine. Every check in the app can be removed.
O!N sends requests without the app :: They don't even need your app.
X!A opens your screens, sends you data :: Through the same doors that friendly apps use.
T!A looks at an unlocked phone :: Tokens, history, and everything that opens without a new check.
N!A pretends to be your server :: TLS stops this, unless someone switched off its checks.
A>S a request :: By now you know that it may come from anyone.
S>S who, what, how much, allowed? :: The only place you own. Every rule about money lives here.

== mlab | 4 | Your mobile hacking lab
what: Learn by breaking things that are **made to be broken**, or that you built yourself. You need little: an emulator without the store's protections, a proxy, a decompiler and Frida.
A good order:
- **Read:** unpack an app with **jadx** and find something it shouldn't contain.
- **Watch:** put **mitmproxy** or ZAP between the app and the server.
- **Change:** hook a function with **Frida**.
Never test an app or a server without permission. A bug bounty page is permission, within its written limits.
know: You already know what the inside of an app looks like. Most people who start with this don't.
ai: It explains tools well and invents flags and class names. Try everything on your own lab, and believe the screen, not the text.
do: Install an emulator image with root access. Solve the first DIVA exercises and the first OWASP crackme. Write three sentences about each: what was wrong, how you found it, how to fix it.
q: You find a hole in a real app while just looking around. What now?
a: Stop, and don't go deeper to prove it. Don't look at other people's data. See if the company has a security contact or a bounty page, and report it privately. Curiosity isn't a permission.
got: You can go from an unknown app file to its main addresses and secrets in one evening, in your lab.
ref: OWASP MASTG: the testing guide | https://mas.owasp.org/MASTG/
ref: OWASP crackmes | https://mas.owasp.org/crackmes/
ref: DIVA: an insecure app to practise on | https://github.com/payatu/diva-android
decide: May I attack this?
@1 Did you build it, and does it run only on your own machines?
Yes -> =Go ahead. This is the best practice there is.
No -> 2
@2 Is it made for practice, such as DIVA or the OWASP crackmes?
Yes -> =Go ahead, on your own emulator.
No -> 3
@3 Is there a public bounty or a written agreement that covers exactly this app and this kind of test?
Yes -> =Go ahead, inside its limits. Read what's excluded, and stop at the first proof.
No -> =No. It can be a crime even if you mean well. Write to the owner and ask.

== mrev | 4 | Taking an app apart
what: Your app file is public. Anyone can download it, unzip it and read it. From Kotlin and Java, a decompiler gives back readable code. From machine code, such as Swift or a Dart release, you get less structure. But **strings, addresses, names of screens and libraries** are still there.
**Obfuscation** shortens names. It costs the attacker time, not success.
So the rule is simple: **nothing in the app is a secret**. If a key in the app would let someone do harm, the design is wrong, not the hiding place.
know: The API key you put into a build setting is in the app file as plain text.
ai: It splits a key into three strings and joins them at run time. Whoever watches the traffic sees it complete.
do: Take your own release build. Give yourself one hour with jadx, `strings` and a zip tool. List every address, key and hidden screen you find.
q: A library needs an API key inside the app. How do you live with that?
a: Assume that it's public. Limit it at the provider: only this app's signature, only these functions, with a spending cap. If it can do harm even so, call the service from your server instead.
got: You know what a stranger can learn from your app in an hour, because you've done it.
ref: jadx: from app file to readable code | https://github.com/skylot/jadx
ref: OWASP MASTG: the testing guide | https://mas.owasp.org/MASTG/
bars: How quickly these fall out of an example app, in minutes | minutes
Addresses and API keys in plain text | 2 | search the unpacked files for "http" and "key"
A key hidden with Base64 or in pieces | 10 | find where it's used and read on from there
A check in obfuscated code | 60 | names are gone, but the calls to the system aren't

== mhook | 4 | Changing an app while it runs
what: **Frida** puts a small script into a running app. With it you can watch every call of a function, change what goes in and what comes out, or replace the function.
So any check that ends in **"yes or no" inside the app** can be answered by the attacker: is this phone rooted, was the fingerprint right, is the certificate good?
The way out isn't a cleverer check. Make the check **produce something** that's needed later: a key that the hardware releases only after a real fingerprint, or a signature that the server verifies.
know: It's a debugger that the attacker holds. You've changed a variable in a debugger to get past a condition.
ai: It writes `if (authenticated) showBalance()`. One changed return value, and that's the end of your fingerprint check.
do: In your lab, write a small app with a fingerprint check that returns true or false. Get past it with Frida. Then rebuild it with a key from the keystore, and try again.
q: With the second design, what does the attacker get if they replace the function's answer with "true"?
a: Nothing useful. The app goes on, but the key wasn't released, so the data stays encrypted and the server gets no valid signature. The yes was never the thing that opened the door.
got: You look for yes-or-no checks in a review and can say what to put in their place.
ref: Frida: documentation | https://frida.re/docs/home/
ref: Android: biometrics with a cryptographic key | https://developer.android.com/identity/sign-in/biometric-auth?hl=en
seq: H Attacker venetian-mask; A App smartphone; K Secure_hardware key; S Server server
A>K is this the right finger? :: Design one: a question with yes or no.
H!A replace the answer: yes :: The function is replaced. The hardware's opinion no longer matters.
A#! opens the balance :: The door was a sign that said "door".
A>K sign this payment :: Design two: the key works only after a real fingerprint.
H!A replace the answer: yes :: The same trick again.
K!A no finger, no signature :: The hardware never saw a finger. There's nothing to replace, because something is missing.
A>S payment without a valid signature :: The attacker sends it anyway.
S!A refused :: The server checks the signature with the public key. Here it ends.

== mkeys | 4 | Keys in hardware, and fingerprints
what: Phones have a small, separate, protected place for keys: the **Secure Enclave** on iPhones, and secure hardware behind the **Keystore** on Android. The key is made there and **never comes out**. You send in something to sign or decrypt, and get the result.
You can attach a condition: only when the phone is unlocked, only after a fingerprint, gone if someone adds a new finger.
A fingerprint is never sent anywhere. The hardware says "it matched" and lets the key work.
know: Secure storage plugins use this. They keep a key in hardware and use it to encrypt a small file.
ai: It encrypts data with a key that it writes into the code. That's a locked door with the key taped to it.
do: Create a key that needs a fingerprint for each use. Sign a payment with it and check the signature on your server. Add a new fingerprint to the phone and see what happens to the key.
q: Someone copies all files of your app from a phone with full access. What can they do with a token that's encrypted with a hardware key?
a: On another machine, nothing: the key stayed in the phone. On the same phone, with full control, they may be able to make the app or the hardware use the key. Copying is prevented, misuse isn't. That's why tokens should be short-lived.
got: You can explain why "encrypted" means nothing until you know where the key is.
ref: Android: the Keystore system | https://developer.android.com/privacy-and-security/keystore?hl=en
ref: Apple: protecting keys with the Secure Enclave | https://developer.apple.com/documentation/security/protecting-keys-with-the-secure-enclave
seq: P Person user; A App smartphone; K Secure_hardware key; S Server server
A>K make a key pair, only after a fingerprint :: Once, when the feature is switched on.
K>A here's the public half :: The private half never leaves. There's no command to export it.
A>S this is my public key :: While the person is freshly logged in. The server keeps it with the account.
P>A pay 200 :: Later, an important step.
S>A sign this: "200 to Mina, number 8841" :: A fresh number, so an old signature can't be used again.
A>K sign it :: The app can ask. It can't do it itself.
P>K touches the sensor :: Checked inside the protected part.
K>A signature :: The proof: this phone, this person, this payment.
A>S signed payment :: The server checks it with the public half.

== mleak | 4 | Where apps leak
what: Few apps are broken by clever attacks. Most simply leave things lying around:
- **Logs** with tokens and names, sent on to a crash service.
- **Backups:** on Android, much of your app's data is backed up by default.
- **Screenshots**, and the picture the app switcher takes when you leave.
- **Clipboard**, which the next app they open can read.
- **Notifications** on a locked screen.
- **Keyboards, caches and web views** that remember what was typed.
Go through this list for every screen that shows something private.
know: You've printed a whole response while hunting a bug. Is that line still in the release?
ai: It logs the full request and response "for easier debugging". It's its favourite habit.
do: Use your app for five minutes. Then search all its files, the logs and the backup for your own name, a token and an amount. Every hit is a finding.
q: Should you block screenshots in the whole app?
a: Only where it counts: codes, full card numbers, recovery words. People take screenshots of receipts for good reasons, and blocking them makes honest people angry. On Android a window flag does it. On iOS you can cover the screen when the app leaves the foreground.
got: You can list what your app leaves on a phone after logout, and it's almost nothing.
ref: OWASP MASVS: storage | https://mas.owasp.org/MASVS/05-MASVS-STORAGE/
ref: Android: what auto backup includes | https://developer.android.com/identity/data/autobackup?hl=en
spot: Code after a login. Which line will show up in a security report?
Future<void> onLogin(Session s) async {
  await secureStore.write('refresh', s.refreshToken);
!  log.info('login ok: ${s.toJson()}');
  analytics.event('login', {'method': s.method});
  router.go('/home');
}
=> `toJson()` contains the tokens. The log ends up on the device, and often in a crash service that many people can read. Log that it happened, and never the object.

== mtoken | 4 | Login and refresh on a phone
what: After login the app holds two things: a short-lived **access token** for requests and a long-lived **refresh token** to get new ones. On a phone, three details decide whether it works.
- **Log in through the system browser**, not a web view inside your app. An app can read everything typed into its own web view.
- **PKCE:** a one-time secret, so a stolen login code is useless.
- **One refresh at a time.** Many servers give a new refresh token on every use and see a second use of the old one as theft.
On logout, tell the **server** too, and delete all data of that user.
know: Users who are logged out "at random" are often this: two requests refreshed at the same moment.
ai: It puts a refresh into each request's error handler. Five requests fail together, five refreshes start, four of them with a used token.
do: Set the access token to 30 seconds. Open a screen with five requests after a minute and count the refreshes on the server. The right number is one.
q: The refresh fails because there's no network. Do you log the person out?
a: No. Only a clear "this token isn't valid" from the server ends the session. For anything else, keep the login and show saved data. Otherwise every tunnel is a logout.
got: Nobody is ever logged out by a bad network or by two requests at once.
ref: OAuth 2.0 for native apps, RFC 8252 | https://www.rfc-editor.org/rfc/rfc8252.html
ref: OAuth security best practice, RFC 9700 | https://www.rfc-editor.org/rfc/rfc9700.html
sim: refresh

== mpin | 4 | TLS on a phone, and pinning
what: TLS proves that you're talking to the right server, if the phone checks the certificate properly. It does by default. Most real holes come from someone **switching the check off** for a test server and forgetting about it.
**Pinning** goes further: the app accepts only certificates or keys it knows. That stops a wrongly issued certificate and makes watching the traffic harder.
But it has a price: change your key without a plan, and **every installed app stops working**, and you can't reach them. Android's own guide advises against it for most apps.
Always include a **backup key**, and a way out.
know: A proxy shows your app's traffic only after you've made the phone trust it. That's the check at work.
ai: It answers a certificate error with code that accepts every certificate. The error is gone, and so is the protection.
do: Look at your app's traffic with mitmproxy in your lab. Search your code for anything that touches certificate checks. Then plan a key change on paper: who does what, and how many weeks before?
q: Does pinning stop the owner of the phone from reading your traffic?
a: No. They can remove the check with Frida, or change the app. It protects honest people from others in between. Against the owner it's a speed bump.
got: You can argue for or against pinning in your app, with the rollover plan in your hand.
ref: Android: TLS and why pinning isn't recommended | https://developer.android.com/privacy-and-security/security-ssl?hl=en
ref: OWASP: pinning cheat sheet | https://cheatsheetseries.owasp.org/cheatsheets/Pinning_Cheat_Sheet.html
decide: Should this app pin certificates?
@1 Do you control the server's keys and know when they change?
No -> =Don't pin. Somebody else's renewal will switch your app off.
Yes -> 2
@2 Would someone in the network path gain much, such as in banking or health?
No -> =Normal TLS is enough. Spend the time on access checks on the server.
Yes -> 3
@3 Do you have a backup key in the app and a tested plan for changing keys?
No -> =Not yet. First make the plan, or you're building your own outage.
Yes -> =Pin the public keys, with a backup and an expiry date, and watch for failures. And still treat every request as hostile.

== mlink | 4 | Doors other apps can open
what: A deep link lets the outside open a screen in your app **with data**. So it's an input from strangers, just like a web address.
Two different dangers:
- **Someone else catches your link.** With a custom scheme such as `wallet://`, any app can claim it. **App Links** and **Universal Links** are tied to your web domain, and the system checks that.
- **Someone sends you a bad link.** `wallet://pay?to=X&amount=500` must never pay. It may fill in a form that a person confirms.
On Android, every part of your app marked as **exported** is a door as well.
know: You've tested your deep links by typing them. So can everyone else.
ai: It handles a link by doing what it says. It doesn't ask who sent it.
do: List all links and exported parts of your app. Call each one from the command line with missing, wrong and hostile values. Try to reach a private screen without logging in.
q: Why shouldn't a login code come back through a custom scheme alone?
a: Another app can register the same scheme and receive the code. A verified link prevents that, and with PKCE a caught code is worth nothing, because the secret that belongs to it never left your app.
got: You know every door of your app, and what happens when a stranger uses it.
ref: Android: unsafe use of deep links | https://developer.android.com/privacy-and-security/risks/unsafe-use-of-deeplinks?hl=en
ref: Apple: universal links | https://developer.apple.com/documentation/xcode/allowing-apps-and-websites-to-link-to-your-content
seq: W Web_page globe; O System shield; X Hostile_app bug; A Your_app smartphone
W>O open wallet://login?code=8f2 :: A custom scheme has no owner.
O!X here's a login code :: The hostile app has registered the same scheme.
X#! has the code :: Without PKCE, it could now log in as this person.
W>O open https://wallet.example/login?code=8f2 :: The same thing, as a verified link.
O# check the file on wallet.example :: The domain names the one app that may open its links.
O>A here's a login code :: Only your app gets it.
W>O open https://wallet.example/pay?to=X&amount=500 :: A verified link can still carry hostile content.
O>A pay? to=X, amount=500 :: It arrives at the right app. That says nothing about who wrote it.
A# fill in the form, wait for a person :: The link may suggest. It may never act.

== mweb | 4 | Web views and the bridge
what: A web view is a browser inside your app, without an address bar, so nobody can see where they are. If you add a **bridge**, JavaScript on that page can call functions in your app.
Now the question is: **which page** is in there? One redirect, one hole in your own website, one link followed, and a stranger's script holds your bridge.
Keep it tight: only your own addresses, no local files, JavaScript only where it's needed, and a bridge that offers **tiny functions** and checks who's calling.
Open everything else in the system browser.
know: The help page and the terms and conditions are web views in most apps. Do they need a bridge? Do they need JavaScript?
ai: It offers `callNative(name, args)` to the page, because one general function is elegant. For an attacker it's a remote control.
do: Take a web view in your app. Try to make it load another domain, through a link, a redirect or a parameter. Then list what the bridge would let that page do.
q: Your own site is the only one allowed, but it has an [[../xss|XSS]] hole. What can the attacker do in the app?
a: Everything the bridge offers, as your page. The list of allowed addresses doesn't help, because the address is right. So the bridge must be harmless on its own: no token to hand out, no payment without a native confirmation.
got: You can list every web view in your app with its addresses, its settings and its bridge.
ref: Android: insecure native bridges | https://developer.android.com/privacy-and-security/risks/insecure-webview-native-bridges?hl=en
ref: OWASP MASVS: platform interaction | https://mas.owasp.org/MASVS/09-MASVS-PLATFORM/
spot: Settings for a page with "Terms and conditions". Which line gives the most away?
final web = WebViewController()
  ..setJavaScriptMode(JavaScriptMode.unrestricted)
  ..setNavigationDelegate(onlyOurDomain)
!  ..addJavaScriptChannel('App', onMessageReceived: runAnyCommand)
  ..loadRequest(Uri.parse('https://wallet.example/terms'));
=> A page of text gets a channel that runs any command. One hole in the website and it's a remote control for the app. This page needs no bridge at all, and probably no JavaScript either.

== mattest | 4 | Is this really my app?
what: Your server gets a request. Does it come from your real app on a real phone, or from a script? **Attestation** asks a third party: Google with **Play Integrity**, Apple with **App Attest**.
The phone's hardware and the system's maker vouch for the app. The server checks that statement, not the app itself.
It raises the price of an attack. It doesn't end it: there are false alarms, old phones without support, and farms of real phones.
So treat it as **one signal among several**, and choose the reaction by risk.
know: Root detection inside the app is the weak version. The app asks itself, and the attacker writes the answer.
ai: It checks the result in the app and closes the app when it's bad. The check belongs on the server, because the app is what you doubt.
do: Write down what your server does for each result: fine, unknown, bad. For three actions: look at the balance, send a small amount, send a large one.
q: Two percent of your honest users have phones that fail the check. What do you do?
a: Don't lock them out. Allow low-risk actions, ask for an extra step for risky ones, and watch what these phones do. Blocking everyone costs you more honest people than attackers.
got: You can explain what attestation proves, what it doesn't, and what your server does in the unclear cases.
ref: Android: Play Integrity API | https://developer.android.com/google/play/integrity/overview?hl=en
ref: Apple: establishing your app's integrity | https://developer.apple.com/documentation/devicecheck/establishing-your-app-s-integrity
seq: S Your_server server; A App smartphone; V Apple_or_Google shield
A>S I'd like to send 900 :: An action that's worth checking.
S>A fresh number: 5521 :: So an old statement can't be used again.
A>V vouch for me, with 5521 :: The system looks at the app, the phone and where the app came from.
V>A signed statement :: The app only carries it. It can't change it without breaking the signature.
A>S statement + request :: Now the server has something it can check.
S# genuine app, 5521 is right, phone is fine :: One signal of several: amount, history and location count too.
S>A allowed :: For an unclear result it would ask for one more step, not simply say no.

== mperm | 0 | Permissions people say yes to
what: A permission is a question to a person, at a moment you choose. Ask **at the moment of use**, when the reason is obvious. Someone who taps "scan" understands why you want the camera.
You get very few chances. After a second "no" on Android, the dialog no longer appears. On iOS it's usually after the first.
Best of all is **not needing it**: the system's photo picker gives you one picture without access to all of them.
And every "no" needs a way to go on. Typing the number is fine too.
know: Five dialogs at the first launch, before the app has shown anything. You tap "no" as well.
ai: It asks for everything at the start, because that keeps the code in one place.
do: List your app's permissions. For each: when do you ask, what happens after "no", and is there a picker or a rougher version that would do?
q: Someone said no to the camera and now taps "scan" again. What do you show?
a: A short explanation of what scanning needs, with a button to the settings, and next to it the other way: type the number. Don't nag, and don't show a dead button.
got: Your app is useful with every permission refused.
ref: Android: request runtime permissions | https://developer.android.com/training/permissions/requesting?hl=en
ref: Apple: design guidelines on privacy | https://developer.apple.com/design/human-interface-guidelines/privacy
decide: Do you need to ask for this permission?
@1 Can the system do it for you, such as with a photo picker, a contact picker or the camera app?
Yes -> =Use that. The person chooses one thing, and you need no permission.
No -> 2
@2 Would a rougher version do, such as "about here" and not "exactly here"?
Yes -> =Ask for the rough one. More people say yes, and you hold less that can leak.
No -> 3
@3 Has the person just started something that clearly needs it?
No -> =Wait. A question without a reason gets a no, and you may not get another chance.
Yes -> =Ask now. If the reason isn't obvious, say it in one sentence first. And have a way to go on without it.

== mfraud | 0 | When the user is the target
what: Often nobody attacks your code. They attack the **person** holding the phone.
- A hostile app draws a fake login **over** yours, or reads the screen through accessibility services.
- A caller says "I'm from the bank, read me the code".
- Someone takes over the **phone number** and receives all text messages.
- A "helper" watches through screen sharing.
Technology helps a little: refuse touches while something covers your screen, use passkeys and not codes, tell people what a code is for. The rest is **slowing down** the dangerous moment.
know: The SMS code that everyone types without reading is the weakest part of many good systems.
ai: It suggests more checks for everyone. Fraud is a moving target, and every check also stops honest people. You need numbers for both.
do: Read three reports about real scams in your country. For each, find the moment when your app could have noticed something, and write the sentence you'd show.
q: Someone is on a phone call while sending a large amount to a new recipient. What could the app do?
a: Those are three risk signals at once. Show a clear warning about this very scam, wait a few minutes, or ask for a second step. Let them decide, but not in a hurry, because hurry is the attacker's tool.
got: You design the dangerous moments for a frightened person, not for a calm one.
ref: Android: tapjacking and overlays | https://developer.android.com/privacy-and-security/risks/tapjacking?hl=en
ref: Passkeys: why they resist phishing | https://developers.google.com/identity/passkeys?hl=en
seq: C Caller venetian-mask; P Person user; A Your_app smartphone; S Your_server server
C!P "Bank security. Your money is in danger" :: No code is broken. Fear is the tool.
C!P "Move it to this safe account, now" :: Hurry is the second tool.
P>A 5,000 to a new recipient :: Correct login, correct fingerprint. Everything looks fine.
A>S new recipient, high amount, call in progress :: Three small signals together make a big one.
S>A wait and warn :: The server decides, so the rule can change without a release.
A>P "Did someone call and tell you to do this?" :: One clear question about this very trick, not a wall of text.
P# stops for a moment :: That's what the attacker feared.
P>A cancel :: You didn't stop an attack on code. You gave a person time.

== mpriv | 0 | Privacy: collect less
what: The safest data is data you never had. Before you collect something, ask: what for, how long, who else sees it, and could we do without?
Laws and stores want answers too. Both stores make you **declare** what you collect, including what the **libraries** in your app collect. On iOS, tracking people across other companies' apps needs their permission.
Private also means: people can see their data, take it with them and have it **deleted**, on the server and in backups too.
know: The analytics library somebody added three years ago still sends the advertising ID. You answer for it.
ai: It logs "everything, just in case". Each field is a future question from a lawyer.
do: Record your app's traffic for one normal day. List every company that received something. Compare it with your privacy label in the store.
q: Someone deletes their account. What has to happen?
a: Personal data goes, everywhere: database, search, analytics, support tools, and backups after their normal time. What the law makes you keep, such as payment records, you keep apart and only that long. Tell the person which is which.
got: You can answer "what do you know about me?" for your app, completely.
ref: Apple: privacy manifest files | https://developer.apple.com/documentation/bundleresources/privacy-manifest-files
ref: Google Play: the data safety form | https://support.google.com/googleplay/android-developer/answer/10787469?hl=en
decide: Should you collect this?
@1 Can you name the decision that it helps you make?
No -> =Don't collect it. "It might be useful" is how you get a leak with nothing in return.
Yes -> 2
@2 Would a count or a rough value do, without knowing who?
Yes -> =Collect that. "Most people stop at step 3" needs no names.
No -> 3
@3 Would people be surprised to learn that you have it?
Yes -> =Ask them clearly, make it optional, and be ready to live without it.
No -> =Collect it, with a date on which it's deleted and a short list of who may see it.

== msdk | 0 | Other people's code in your app
what: Every library in your app runs with **your rights**: your permissions, your network, your user's data. A crash in it is your crash. A leak in it is your leak.
Before adding one, ask: who maintains it, what does it send, how big is it, what does it do at start, and how would we get rid of it?
Then keep it on a leash: a fixed version, one place in your code that talks to it, and a switch to turn it off from the server.
know: Your app depends on ten packages, and they depend on a hundred. You've read perhaps two.
ai: It suggests a package by name from memory. It may be abandoned, or not exist at all, and attackers register such invented names.
do: List all packages, including the indirect ones. Mark those without a release in two years. Choose one that you could replace with 50 lines of your own.
q: An ads library crashes for 3% of your users after its server sent something new. You changed nothing. What helps now?
a: A switch on your server that stops the library from starting. Without it, you wait for a release, a review and an update on each phone. Next time, no library starts without such a switch.
got: You can name every library that starts with your app, and switch off the ones you could live without.
ref: OWASP: vulnerable dependency management | https://cheatsheetseries.owasp.org/cheatsheets/Vulnerable_Dependency_Management_Cheat_Sheet.html
ref: OWASP MASVS: code quality and dependencies | https://mas.owasp.org/MASVS/10-MASVS-CODE/
arch: A Your_app smartphone 1,0; W Your_wrapper box 1,1; L Library layers 0,1; P Your_permissions shield 0,0; V Library's_server globe 0,2; F Your_flag server 2,1
A>L start it :: The usual way: the library is called from thirty places.
L>P uses your camera, contacts, network :: It has every right your app has.
L>V sends something :: What? Your privacy label says you know.
V!L new settings :: Their server changes, and your app crashes. You shipped nothing.
A>W only through here :: A better way: one small class of your own.
W>F may it start? :: A question to your own server, with a saved answer for offline.
F!W no :: Three minutes after the first crash reports.
W# does nothing :: The rest of the app goes on without it.
