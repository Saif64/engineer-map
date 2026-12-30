== mmodel | 4 | The phone belongs to the attacker
what: On a server, you own the machine. On a phone, **someone else does**, and sometimes that someone is attacking you. They can open your app, change it, watch its traffic and lie to it.
So sort your worries by who holds the phone:
- **The owner attacks you:** cheating, free money, copying your API.
- **A thief or a partner holds it:** what can they see and do?
- **Another app on it** is hostile.
- **The network** is hostile.
Each has different answers. For the first one, only **the server** helps.
know: You decide things in the app all day: is the button active, is the limit reached. To an attacker those are suggestions.
part: Your code works away from home
Code on your server runs in a locked building. Nobody can stop it in the middle, read its memory or swap a line. You choose the machine, and you're the only one with a key.
The code in your app has none of that. You hand a copy to every person who installs it. From then on it runs on **their** machine, with their system, their tools and as much time as they like. They can read the file, watch it work, change it and run the changed version.
This gives you two worlds with a line between them. The line is called a **trust boundary**: the place where data passes from something you don't control to something you do. For an app, that boundary runs along the edge of your server. Everything that comes from a phone is a **claim**. "I'm Mina." "The limit isn't reached." "The fingerprint was right." The server has to check each claim, or decide that it doesn't matter if it's a lie.
quiz: The app tells your server "the fingerprint was right". What is that to the server?
- A proof :: The app runs on someone else's machine, and they can change it.
* A claim :: Everything that comes from a phone is one. The server checks it, or decides that a lie doesn't matter.
- A mistake :: It may well be true. The server just can't rely on it.
part: Four attackers, four different walls
"Is the app secure?" has no answer, because it doesn't say against whom. Take the attackers one by one.
- **The owner of the phone** can do everything on it. They can take full control of the system (that's called "root" on Android and "jailbreak" on iOS). They want free money, a cheat, or your API for their own script. Nothing on the phone stops them for good.
- **A person nearby** holds the phone for a while: a thief, a partner, a colleague. They aren't technical. The screen lock stops them. If the phone is already unlocked, only a fresh fingerprint or PIN inside your app does.
- **Another app** sits on the same phone. The [[mproc|sandbox]] keeps it away from your memory and your files. It can still knock on every door you leave open: links, exported screens, the clipboard, the screen itself.
- **The network** is whoever runs the wifi, or anyone in between. **TLS**, the encryption behind `https`, stops them from reading and changing the traffic. That works as long as nobody switched off its checks.
Three of these walls are built by others: the system's makers and the authors of TLS. Your job there is mostly not to break them. The first attacker is different, and most people get that one wrong.
film: Same app, four attackers
T icon:user 2,2 26x34 Thief
X icon:bug 72,2 26x34 Other app
O icon:venetian-mask 2,62 26x34 Owner
N icon:wifi 72,62 26x34 Network
P box 32,12 36x60 Your app
t chip 36,26 28x18 login token
~g chip 36,50 28x18 sandbox
~s chip 34,80 32x12 server rule
>  :: One app with a login token in it, and four attackers around it. Ask for each one: who stops them?
> X bad; g show good :: Another app wants the token. The system's sandbox keeps it out.
> X dim; N bad; g "TLS" :: Someone in the network wants to read it on its way. TLS encrypts it.
> N dim; T bad; g "screen lock" :: A thief has the phone in their hand. The screen lock stops them, unless the phone is unlocked.
> T dim; O bad; g bad "nothing"; t bad :: The owner knows the code and controls the system. Nothing on the phone stops them, so count the token as readable.
> s show good; g dim :: What helps is a rule on your server. The token then opens this one account, within its limits, and nothing more.
part: The app is only one way to reach your server
Your app is only a comfortable way to send requests. Anyone who has seen one request can send the same one with a small script, and put another number in it.
Say the app greys out the "send" button above 10,000. For honest people that's friendly: they learn about the limit before they wait for an answer. For an attacker the button doesn't exist.
So each rule needs two homes. In the app it's a **courtesy**. On the server it's the **rule**. If you can afford only one of them, take the server.
film: The limit that lived in the wrong place
A box 2,4 40x40 Your app
l chip 8,22 28x18 limit: 10,000
O icon:venetian-mask 4,58 26x34 Owner
S box 60,4 38x92 Your server
~r chip 33,64 24x18 pay 900,000
m fill 66,20 26x18 paid: 0
~k chip 64,44 30x12 max 10,000
> l hot :: Your app refuses to send more than 10,000 a day. The button turns grey, and everything looks safe.
> l plain; O hot; r show :: The owner of the phone doesn't use the button. They write the same request by hand, with another number.
> O plain; r 66,66 hot :: To the server it's a request like any other. It can't see that no app was involved.
> r plain; m bad "paid: 900,000" :: Nobody told the server about the limit. So it pays.
> m plain "paid: 0"; r 33,64; k show good :: Now the same rule lives on the server too.
> r 66,66 bad "refused" :: The same request again. This time the rule runs on the one machine that the attacker doesn't own.
quiz: Your app greys out the "send" button above 10,000. Whom does that stop?
- Nobody at all :: Honest people do learn about the limit early. That's worth something.
- An attacker :: They send the request with a small script, and there the button doesn't exist.
* Honest people :: In the app, the limit is a courtesy. On the server, it's the rule.
part: Write it down: a threat model
A **threat model** is a list of what could go wrong, made before it does. One page is enough. For each screen or feature, ask four questions:
1. What's worth something here? Money, a token, a name, a location.
2. Which of the four attackers wants it, and what's the worst they can do?
3. What stops them, and **on whose machine** does that run?
4. If they succeed, does it hurt one account or all of them?
The last question sorts the list. A thief with an unlocked phone hurts one person. A missing check on your server hurts everyone at once, from a sofa on the other side of the world. That one comes first.
To check that you forgot nothing, use the **MASVS**. It's a free list from OWASP, an open community that writes security guides. It sorts what a safe app needs into groups: storage, cryptography, login, network, contact with the system, code, privacy, and resilience. Resilience means making the app harder to take apart. The MASVS says clearly that it comes on top of a good design and can't replace one.
part: A worked example
A wallet app has the feature "send money". Here's its threat model, on one page.
- **The owner** changes the amount, or sends the request without the app. *On the server:* the daily limit, the balance, and whether this account may send at all.
- **The owner** puts another sender in the request: `"from": "mina"`. *On the server:* the sender comes from the login, never from the request.
- **A thief** opens the unlocked phone and sends 500 to themselves. *In the app and on the server:* each payment needs a fresh fingerprint, in a form the server can check. How that works is in [[mhook|changing an app while it runs]].
- **Another app** opens the "send" screen with an amount already filled in. *In the app:* a link may fill in a form. A person confirms it.
- **The network** shows a false server. *In the app:* the normal TLS checks, untouched.
Now look at the first two. No fingerprint, no hiding and no encryption in the app helps against them. They're a few lines on the server, and without those lines everything else is decoration.
part: Common mistakes
- **Asking "is it secure?" without a "against whom".** The talk goes in circles, and in the end someone adds root detection. Name the attacker first, then the measure.
- **Trusting a field because the app fills it in.** `isAdmin`, `price`, `userId` and `discount` arrive from the phone. Send another value by hand and see what the server does.
- **Checking only the upper limit.** An amount of -5,000 is below 10,000 too. On a careless server it gives the attacker money. Check that it's above zero as well.
- **Giving up on the app because "it can be hacked anyway".** The other three attackers are real, and there the app and the system help a lot.
ai: Asked for security, it adds root detection and hides strings. Ask which of the four attackers each measure stops.
do: Play the owner of the phone against your own small server. You need only Dart and a terminal.
1. Save this as `server.dart`. It believes everything it's told.
``` Dart
import 'dart:convert';
import 'dart:io';
var today = 0;
void main() async {
  final s = await HttpServer.bind('localhost', 8080);
  await for (final r in s) {
    final body = jsonDecode(await utf8.decodeStream(r));
    final amount = body['amount'] as int;
    today += amount;
    r.response.write('sent. today: $today\n');
    await r.response.close();
  }
}
```
2. Start it with `dart run server.dart`. Then pretend to be the attacker, in a second terminal:
``` In a terminal
curl -d '{"amount": 900000}' localhost:8080
```
You see `sent. today: 900000`. Your app's limit of 10,000 was never asked, because no app was involved.
3. Put the rule where it belongs, right above `today += amount;`, and start the server again:
``` Dart
if (amount <= 0 || today + amount > 10000) {
  r.response.statusCode = 403;
  await r.response.close();
  continue;
}
```
4. Send 6,000 twice, and then -5,000. Add `-i` after `curl` to see the status. Only the first one gets `200`. The other two get `403`.
5. Now draw your own app with every place where data rests or moves. For each of the four attackers, write down the worst thing they can do. Choose the top three.
q: "Our app checks the daily limit before sending." Whom does this protect?
a: Honest people from a surprise: they see the limit before they send. It doesn't stop the owner of the phone, because they can send the request without your app, and then the check never runs. The limit has to be checked on the server, the only machine in the story that the attacker doesn't own. The one in the app is a courtesy.
got: For any protection you can say which attacker it stops, and which it doesn't.
ref: OWASP MASVS: the mobile security standard | https://mas.owasp.org/MASVS/
ref: OWASP mobile top 10 | https://owasp.org/www-project-mobile-top-10/
ref: Android: the application sandbox | https://source.android.com/docs/security/app-sandbox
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
part: Why build a lab at all
You can read that "a check in the app can be removed" and nod. Then you write such a check on Monday, because it feels solid. It stops feeling solid once you've removed one yourself.
A lab has a second use, and it's the more important one. It shows whether your **defence** works. "We fixed it" is a hope until the attack that worked yesterday fails today. For that you need a place where you may attack, as often as you like, without hurting anyone.
That place is small: your computer, an emulator, an app of yours and a server of yours. Everything in it belongs to you. That's what makes it legal, and also what makes it calm: nothing you break there matters.
part: Three ways to look at an app
Each tool looks at another moment in the life of an app.
- **Read the file.** An app is a packed file. **jadx** unpacks an Android app and turns its code back into Java that you can read. This is called **static analysis**: the app isn't running.
- **Watch the traffic.** A **proxy** is a program that sits between the app and the server. **mitmproxy** and ZAP are such programs. They show every request and let you change it on the way.
- **Change the running app.** **Frida** puts a small script into the app while it runs, and there it can watch or replace single functions. This is **dynamic analysis**.
And there's `adb`, the cable to your Android phone or emulator. It installs apps, reads the log, opens screens and gives you a command line on the phone.
Start with reading, since it's the easiest. What you find there tells you what to watch, and that tells you what to change.
film: Three tools, three moments
F box 2,4 28x92 On disk
f chip 5,24 22x18 app file
j icon:search 4,58 24x34 jadx
P box 36,4 28x92 Running
p chip 39,24 22x18 your code
h icon:zap 38,58 24x34 Frida
N box 70,4 28x92 On the way
n chip 73,24 22x18 request
m icon:eye 72,58 24x34 proxy
> f hot :: An app starts its life as a file. It lies there, and anyone who has it can open it.
> f plain; j hot :: jadx reads that file. You see names, texts, addresses and the logic, without starting the app.
> j plain; p hot :: Then the app runs. Its code and its data are now in the phone's memory.
> p "answer: yes"; h hot :: Frida works here. It can watch a function, or change what it answers.
> h plain; p plain "your code"; n hot :: Sooner or later the app talks to your server.
> n "amount: 1"; m hot :: A proxy sits on that road. It shows the request, and it can change it before it goes on.
quiz: You want to read an app's code without running it. Which tool do you take?
* jadx :: It unpacks the file and turns the code back into Java that you can read.
- mitmproxy :: That one sits between the app and the server and shows the traffic.
- Frida :: That one changes the app while it runs.
part: Setting it up
**The emulator.** When you create one in Android Studio, you choose a system image. Take one **without** the Play Store, called "Google APIs" or "AOSP". Images with the Play Store are signed like a real phone, and you can't get full control there. With the others, `adb root` gives you the role of the phone's owner, with every right. That role is called **root**. You'll know it by the prompt: `#` and not `$`.
**On iOS** a real iPhone gives you no such rights, and breaking in ("jailbreak") is often not possible on a new system. But the iOS Simulator runs apps as normal programs on your Mac, so your app's private folder is an ordinary folder there. For the rest, learn on Android. The ideas are the same on both.
**Keep it apart.** Use an emulator only for this, with no private account in it. Root and a watching proxy are exactly the things you don't want on your own phone.
part: From a hole to a test
Finding something is half the work. A good finding always goes through the same steps:
1. **Ask one question.** "Does the app write card numbers into the log?"
2. **Find the smallest proof.** One line in the log, with a card number that you made up. You don't need more.
3. **Name the cause**, not the place. "We log whole objects", not "line 56".
4. **Fix the cause.**
5. **Run the same attack again** and watch it fail. Keep that as a test.
film: The same attack, twice
A box 2,4 60x92 The practice app
c chip 8,22 48x12 card 4111 1111
l fill 8,46 48x12 the log
~x chip 8,70 48x18 card 4111 1111 in the log
E icon:search 68,8 28x34 You
R icon:clipboard-list 68,56 28x36 Report
> c hot :: In your lab, you type an invented card number into the practice app.
> c plain; l hot; x show bad :: It turns up in the log. That's the smallest proof, so you stop looking for more.
> E hot; l plain; R hot "cause: logs input" :: You write down what's wrong, how to repeat it, and the cause.
> E plain; R plain; x hide; l good "the log: failed" :: The fix: the app logs that a payment failed, and never what was typed.
> c hot; E hot :: Now the same attack once more, with the same number.
> R good "fixed, tested" :: The log says "failed" and nothing else. Now you know that it's fixed, because you saw the attack fail.
part: Where your permission ends
"I only looked" doesn't protect you. In many countries it's a crime to get into a system without permission, even if nothing breaks. So ask before you touch something: does it belong to me, or do I have a written yes?
Watch out for one trap. Your own app is yours, but the servers it talks to may not be. A map service, a payment provider or a login service belongs to someone else. In the lab, let your app talk to a fake server on your computer.
A **bug bounty** is a public invitation: a company writes down which of its apps may be tested, how, and what it pays for a finding. Read what's excluded. Stop at the first proof, never open another person's data, and report it privately.
quiz: Your app uses another company's map service. May you attack that service in your lab?
- Yes, because the app is mine :: The app is yours, but the servers it talks to may not be.
- Yes, if I only look :: In many countries, getting in without permission is a crime, even if nothing breaks.
* No, I use a fake server :: It runs on your computer, so everything you attack belongs to you.
part: A worked example
DIVA is an Android app that was made insecure on purpose, for practice. Its first exercise is a payment form. You type a card number, tap the button, and it says that an error happened.
**The question:** where did the number go? You look at the log while you tap:
``` In a terminal
adb logcat | grep diva-log
```
There it is, the full card number in plain text. The code behind it looks like this:
``` Java, shortened
try {
  processCC(cctxt.getText().toString());
} catch (RuntimeException re) {
  Log.e("diva-log", "Error while processing "
    + "transaction with credit card: "
    + cctxt.getText().toString());
}
```
**The report:** "After a failed payment, the app writes the full card number to the system log. To repeat: enter any number and tap the button. Anyone who can read the log, and every crash service that collects it, gets the number."
**The fix:** log a fixed text such as "payment failed" and an error code. Never put user input into a log line. Then type a number again, and search the log for it. Nothing comes back.
Look at how normal that code is. It isn't evil. Someone wanted to find a bug faster. That's what most holes look like.
part: Common mistakes
- **Starting with the hardest tool.** People install Frida, get stuck on versions and give up. Begin with the log and with jadx. They answer most first questions.
- **Practising on a real app "just to look".** You don't have permission, and you don't learn more than on a practice app. Use DIVA, the OWASP crackmes or your own app.
- **Collecting holes without fixes.** Without the cause and the fix it's a trick, not a skill. Write three sentences for each: what's wrong, how you found it, how to fix it.
- **Believing a guide's class names.** Apps change. Look into the file yourself, and trust what's on your screen.
ai: It explains tools well and invents flags and class names. Try everything on your own lab, and believe the screen, not the text.
do: Set up the lab and make your first finding. You need Android Studio, and nothing here costs money.
1. In the Device Manager, create an emulator with a "Google APIs" image and start it. Then become root:
``` In a terminal
adb root
adb shell whoami
```
It answers `root`. If it says "adbd cannot run as root in production builds", your image has the Play Store in it. Choose another one.
2. Install jadx, on a Mac with `brew install jadx`, elsewhere from its GitHub page.
3. Download `UnCrackable-Level1.apk` from the OWASP crackmes page (the link is below), install it and start it:
``` In a terminal
adb install UnCrackable-Level1.apk
```
It notices that your emulator is rooted, says so, and closes. The app asked itself whether it's safe.
4. Run `jadx-gui UnCrackable-Level1.apk` and search for the text "Root detected". Read the few functions that decide this. Each of them answers only yes or no, inside the app. Keep that in mind for [[mhook|changing an app while it runs]].
5. Now your own app, as a debug build. Search its log for a name or a number you just typed (here "Mina"):
``` In a terminal
adb logcat -d | grep -i mina
```
Every hit is a finding. Write your three sentences, fix it and search again.
q: You find a hole in a real app while just looking around. What now?
a: Stop, and don't go deeper to prove it. Don't look at other people's data, because then you've done the harm yourself. See if the company has a security contact or a bounty page, and report it privately, with the steps to repeat it. Curiosity isn't a permission, and a good purpose doesn't replace one.
got: You can go from an unknown app file to its main addresses and secrets in one evening, in your lab.
ref: OWASP MASTG: the testing guide | https://mas.owasp.org/MASTG/
ref: OWASP crackmes | https://mas.owasp.org/crackmes/
ref: DIVA: an insecure app to practise on | https://github.com/payatu/diva-android
ref: Android: emulator images and root access | https://developer.android.com/studio/run/managing-avds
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
part: You publish more than you think
When you upload an app to a store, you publish an archive. An Android `.apk` and an iOS `.ipa` are both zip files. Rename one to `.zip` and your computer opens it.
Inside you find the compiled code, the pictures, the translations, the settings and every library. On Android there's also the **manifest**, a list of all screens, permissions and links of the app.
Nobody has to break in for this. The attacker installs your app on their own phone, like everyone else, and copies the file from there. On an iPhone the store adds a layer of encryption around the program code. But the phone has to remove it to run the app, so someone with full control of the phone can copy the code from memory.
Taking a finished program apart to understand it is called **reverse engineering**. Security testers, competitors and bored students can all do it.
part: What a compiler leaves behind
How much an attacker sees depends on what your code was turned into.
- **Kotlin and Java** become **bytecode**, instructions for a virtual machine. Bytecode keeps the names of classes and functions and the structure of the code. A **decompiler** such as jadx turns it back into Java that looks a lot like yours.
- **Swift, C and a Dart release build** become **machine code**, instructions for the processor. The structure is mostly gone, and reading it takes practice and time.
- **JavaScript** in a hybrid app is shipped as text, usually squeezed into one line. A formatter makes it readable again.
One thing survives in every case: **text**. Your program needs the address of the server, so the address must be in the file. The same goes for error messages, database queries, names of analytics events, hidden test screens, and keys. An attacker doesn't start with the hard part. They search for `http`, `key`, `token`, `debug` and `test`, and see what comes up.
film: What survives the build
L box 2,4 44x92 Your code
R box 54,4 44x92 App file
n chip 6,20 36x18 class LimitCheck
u chip 6,44 36x18 https://api
k chip 6,68 36x18 key sk_51ab
> n hot; u hot; k hot :: Your code contains names, an address and a key. Now you build the app.
> n plain 58,20; u plain 58,44; k plain 58,68 :: From Kotlin, all of it arrives. A decompiler shows almost the code you wrote.
> n hot "class a" :: With obfuscation, the names turn into single letters. Reading gets slower.
> n dim "machine code" :: From Swift or Dart you get machine code. Now the logic is really hard to read.
> u bad; k bad :: But look at the texts. The app needs them to work, so they're in the file in every case.
> L "Your server"; n hide; u plain; k good 6,68 :: The only key that nobody finds is the one that isn't in the file. It stays on your server.
quiz: Your app is compiled to machine code. What can an attacker still read easily?
- Nothing :: The structure is mostly gone, but not everything is.
- The code, almost as you wrote it :: That's true for Kotlin and Java. Machine code takes practice and time.
* The texts, such as addresses and keys :: The program needs them, so they must be in the file.
part: What obfuscation does, and what it doesn't
**Obfuscation** means making code hard to read without changing what it does. On Android the build tool **R8** does it when you switch on `isMinifyEnabled`. It also throws away unused code, which makes the app smaller. In Flutter you add two options to the build:
``` In a terminal
flutter build apk --obfuscate --split-debug-info=symbols
```
Both do the same thing: `LimitCheck` becomes something like `a`. Flutter's own guide says plainly that this only renames things. It doesn't encrypt anything, and it doesn't protect against reverse engineering.
What stays readable? All texts, and every call to the system. The attacker looks for the place where the app calls "show the fingerprint dialog", because Android's own names can't be shortened. From there they read backwards.
Use it anyway. It's cheap, and it makes the lazy attacker choose another app. But keep the `symbols` folder of each release. Without it, your own [[mcrash|crash reports]] are unreadable too.
part: The key in three pieces
Sooner or later someone suggests: "Let's hide the key better." Cut it into pieces, encode it with Base64, encrypt it with a second key that's also in the app. All of these share one weakness. **The app has to put the key together before it can use it.** The attacker doesn't solve your puzzle. They wait at the exit.
film: Hiding a key costs you more than them
A box 2,4 60x92 Your app
a chip 6,22 16x12 sk_
b chip 24,22 16x12 51a
c chip 42,22 16x12 9x
E icon:eye 68,6 28x34 Attacker
S icon:server 68,58 28x38 Map service
~j chip 14,56 36x12 sk_51a9x
> a hot; b hot; c hot :: The key is cut into three pieces, in three files. A search for it finds nothing.
> a plain; b plain; c plain; E hot :: The attacker doesn't look for the pieces. They watch the way out.
> E plain; a hide; b hide; c hide; j show hot :: To use the key, the app has to put it together.
> j 62,44 :: Then it sends the key to the service, complete.
> j bad; E bad :: That's where the attacker reads it. The hiding took you a day, and took them ten minutes.
> E dim; S good "Your server"; j plain "a map, please" :: The way out: the app asks your server. The key lives there, and your server calls the map service.
part: Sort your keys
Hiding doesn't work, so ask something else about each key: what can a stranger do with it?
- **Nothing bad.** It only names your app, like a customer number. Leave it in.
- **Cost you money**, like a key for maps. Limit it at the provider: only this app's signature, only this function, a daily spending cap. The check of the signature can often be faked, so the cap matters most.
- **Read data or move money.** It never goes into an app. Your server holds it and makes the call.
quiz: A key can read customer data. Where does it belong?
- In the app, cut into three pieces :: The app has to put it together before using it. The attacker waits there.
* On your server :: It makes the call, so the key never leaves it.
- In the app, encrypted :: Then the key for that key is in the app too.
part: Changed and signed again
Someone who can read your app can also change it: remove a check, add their own code, and pack it again. Every app has a **signature**, a seal made with the developer's private key. Any change breaks it. So they sign the changed app with **their own** key, and it installs fine as a new app.
What the seal does prevent: this copy can't be installed as an **update** over yours. On iPhones it's harder, since all code needs a certificate from Apple. There's more in [[msign|signing]].
For you it means that a request to your server may come from a changed copy. Whether you can notice that is the subject of [[mattest|is this really my app?]].
part: A worked example
A wallet app sends login codes by text message. The developer calls the message service straight from the app, with this line in the code:
``` Dart
const smsKey = 'live_9f2c71';
```
The app is built with obfuscation. Here's what a stranger does:
1. Unzip the app, search for `live_`, and find the key. Two minutes.
2. Read the public manual of the message service. Now they know the request.
3. Send 40,000 messages of their own. At 0.05 each, that's a bill of 2,000 (example prices). To the service it all looks like you.
Changing the key doesn't help. The new one is in the next version, and all old versions stop working at once.
**The repair:** the app calls your server: "send a code to my number". Your server knows the account, allows three codes an hour, and calls the service with a key that never leaves it. In the app there's nothing left to steal. The attacker can still ask for a code, for their own number, three times an hour.
part: Common mistakes
- **"It's compiled, so nobody can read it."** Compiling was never made for hiding. Run the search from the exercise below on your own file and look at the result.
- **Putting a secret into a `.env` file or a build setting.** That keeps it out of git, not out of the app. The build copies the value into the file.
- **Leaving test things in the release.** Test servers, hidden menus and comments in web files are all found with one search. Remove them at build time.
- **Changing a leaked key and going on as before.** The next one leaks in the same way. Move the call to your server first, then change the key.
ai: It splits a key into three strings and joins them at run time. Whoever watches the traffic sees it complete.
do: Take your own release build apart. No phone needed.
1. Build your Flutter app and unpack it:
``` In a terminal
flutter build apk --release
cd build/app/outputs/flutter-apk
unzip -o app-release.apk -d out
```
2. List every web address in your compiled Dart code. On Windows, use the terminal that comes with Git:
``` In a terminal
grep -aoE "https?://[a-zA-Z0-9./_-]+" \
  out/lib/arm64-v8a/libapp.so | sort -u
```
You'll see your server, and probably some addresses you didn't expect. Those come from libraries.
3. Search for the rest. Replace `http` with `key`, `token`, `test` or the first letters of a key you know.
4. Build again with `--obfuscate --split-debug-info=symbols` and repeat step 2. The addresses are all still there. That's the limit of obfuscation, seen with your own eyes.
5. Open the `.apk` in `jadx-gui`, go to Resources, then `AndroidManifest.xml`. You see every screen, link and permission, as a stranger does.
6. For each key you found, answer: what could a stranger do with it? Move the dangerous ones to your server.
q: A library needs an API key inside the app. How do you live with that?
a: Assume that it's public, because it's in a file that anyone can download. Limit it at the provider: only this app's signature, only these functions, with a spending cap. Then a stolen key is an annoyance and not a disaster. If it can do harm even so, call the service from your server instead, so the key never leaves it.
got: You know what a stranger can learn from your app in an hour, because you've done it.
ref: jadx: from app file to readable code | https://github.com/skylot/jadx
ref: OWASP MASTG: the testing guide | https://mas.owasp.org/MASTG/
ref: Flutter: obfuscate Dart code, and its limits | https://docs.flutter.dev/deployment/obfuscate
ref: Android: how app signing works | https://source.android.com/docs/security/features/apksigning
bars: How quickly these fall out of an example app, in minutes | minutes
Addresses and API keys in plain text | 2 | search the unpacked files for "http" and "key"
A key hidden with Base64 or in pieces | 10 | find where it's used and read on from there
A check in obfuscated code | 60 | names are gone, but the calls to the system aren't

== mhook | 4 | Changing an app while it runs
what: **Frida** puts a small script into a running app. With it you can watch every call of a function, change what goes in and what comes out, or replace the function.
So any check that ends in **"yes or no" inside the app** can be answered by the attacker: is this phone rooted, was the fingerprint right, is the certificate good?
The way out isn't a cleverer check. Make the check **produce something** that's needed later: a key that the hardware releases only after a real fingerprint, or a signature that the server verifies.
know: It's a debugger that the attacker holds. You've changed a variable in a debugger to get past a condition.
part: A debugger in the wrong hands
You know this from your own work. The app stops at a breakpoint, `isPremium` is `false`, you type `true`, and the app goes on as if someone had paid. Nothing in the app noticed. Code can't tell that somebody changed a value between two lines.
On your phone only you can do that. On the attacker's phone, **they** can. The [[mproc|sandbox]] keeps other apps out of your process. It doesn't keep out the owner of the phone, who controls the system that does the checking.
**Frida** makes this comfortable. A helper program runs on a phone where the attacker has full control ("root"). It opens a door into your app's process and puts a small JavaScript engine there. From then on, short scripts can reach every function by its name. If the phone isn't rooted, the same engine can be packed into a changed copy of the app. Security testers use Frida every day, and so will you, on your own app.
part: What a hook is
A **hook** is a detour around a function. When your app calls `isAllowed()`, the call normally lands at the first line of that function. With a hook, it lands in the attacker's script first. The script can look at the arguments, call the real function, change the result, or skip the function completely.
Your code isn't rewritten, and the file stays the same. Only the road to it is different.
film: A detour around the check
A box 2,4 62x92 Your app
E icon:venetian-mask 68,6 28x34 Attacker
H icon:zap 68,56 28x34 Frida
s chip 8,22 50x12 balance hidden
c chip 8,46 50x12 right finger?
k chip 8,72 50x12 check function
> c hot :: Before it shows the balance, the app calls its check function: was that the right finger?
> c plain; k bad "answer: no" :: It wasn't. The function answers "no", and the balance stays hidden.
> k plain "check function"; E hot; H hot :: Now the attacker starts Frida on their own phone. It works inside the app's process.
> E plain; H plain; k bad "always yes" :: It puts a detour in front of the function. The real check is still in the file, but no call reaches it.
> c hot :: The app asks again: was that the right finger?
> c plain; s bad "balance: 8,200" :: It believes the answer it gets. No finger has touched anything.
part: Look for yes or no
Every check that ends in a yes or no inside the app falls to this one trick. Here are the usual ones:
- "Is this phone rooted?" or "Is Frida running?"
- "Was the fingerprint right?"
- "Is this certificate the one we know?"
- "Did this person pay for the premium version?"
Read the code after the answer. If it looks like `if (ok) showBalance()`, then the balance was already in the app before anyone checked. The check is a sign on a door that isn't locked.
On both systems, the simple fingerprint call is of this kind. On iOS, `evaluatePolicy` reports success or failure. On Android, a prompt without a key does the same. In Flutter, `authenticate()` from the `local_auth` package returns a `bool`. They're fine for hiding a screen from a curious child. They don't protect money.
quiz: The app checks for a fingerprint with `if (ok) showBalance()`. What does an attacker need?
* A hook that always answers "ok" :: The balance was already in the app. The check is a sign on a door that isn't locked.
- A copy of the right fingerprint :: Too much work. They change the answer, not the finger.
- The source code of your app :: A script can reach a function in the running app by its name.
part: Make the check produce something
The attacker can replace an **answer**. They can't replace a **thing they don't have**. So build it so that the next step needs such a thing. There are two good ones.
**A key.** The balance or the token is stored encrypted. The key for it is in the phone's secure hardware, and the hardware lets it work only after it has seen the right finger itself. Your app doesn't get a "yes". It gets the decrypted data, or it doesn't. On Android you give the fingerprint prompt a **CryptoObject**, a piece of encryption work that the finger unlocks. On iOS you store the secret in the keychain with an access rule that demands Face ID or Touch ID.
**A signature.** For a payment, the hardware signs the amount and the receiver after the finger. The server checks that signature. More about both in [[mkeys|keys in hardware]].
film: The same trick meets a real lock
A box 2,4 44x92 Your app
K box 54,4 44x46 Secure hardware
d chip 6,22 36x18 balance: x7#q
c chip 6,54 36x18 answer: no
k icon:key 62,16 28x32 key
F icon:fingerprint 62,60 28x34 finger
> d hot; K hot :: The balance is stored encrypted. Only one key opens it, and that key sits in the hardware.
> d plain; K plain; c bad "answer: yes" :: The attacker uses the old trick. The app's function now says "yes".
> d bad :: The app goes on and wants to show the balance. All it has is encrypted bytes.
> F bad "no finger"; k dim :: The hardware never saw a finger, so the key doesn't work. A "yes" inside the app doesn't reach it.
> c plain "wait"; F good "Mina"; k good; d plain :: Now the real person touches the sensor. The hardware checks it by itself and lets the key work.
> d good "balance: 8,200" :: The balance opens. The app decided nothing. It received something that it couldn't make up.
quiz: Which check can't be answered with a false "yes"?
- One that's hidden deep in the code :: Hidden or not, its answer can still be replaced.
- One that asks three times :: Then the attacker replaces three answers.
* One that releases a key :: They can replace an answer, but not a thing they don't have.
part: What detection is still worth
Many apps look for root or for Frida and refuse to start. That check is again a yes or no in the app, so it can be hooked as well. It stops people who only run a finished script. It also locks out honest people with unusual phones.
So treat it as a small speed bump on top. The OWASP standard for mobile apps sees it the same way: such measures never replace a sound design.
And know the limit of the better design. If someone controls the phone **while the real person uses it**, they can wait for the finger and use the key in that moment. That's why each payment needs its own signature, and why the server has its own limits.
part: A worked example
A wallet app hides its history behind a fingerprint. This is version one:
``` Dart, version one
final ok = await auth.authenticate(
  localizedReason: 'Show your payments',
);
if (ok) show(await db.payments());
```
Line 1 asks the system for a finger and gets a `bool`. Line 4 reads the payments from a database that's open the whole time. With one replaced answer, the history is visible.
Version two asks another question. The database is encrypted. Its password is stored behind the fingerprint, so reading it **is** the check:
``` Dart, version two
final secret = await vault.read('dbKey');
final db = await openEncrypted(secret);
show(await db.payments());
```
Here `vault` stands for a small class of yours that uses the keychain on iOS and the Keystore on Android. There's no `if` left. Without a finger, `read` fails, and `openEncrypted` has nothing to open the file with. The attacker can hook all three lines. They get to run a program that lacks the one value it needs.
part: Common mistakes
- **Answering a hook with a second check.** Two yes-or-no checks need two hooks. That's a few more lines for the attacker. Change the design, not the number of checks.
- **Loading the data first and checking afterwards.** If the balance is in memory when the dialog appears, the dialog is only decoration. Look at the network log: did the data arrive before the finger?
- **Letting the server trust a field like `"fingerprint": true`.** That's the same yes or no, sent over the network. The server needs a signature that it can check.
- **Calling an app safe because Frida fails on it.** Perhaps you had the wrong version. Judge the design by asking what's missing when the answer is a lie.
ai: It writes `if (authenticated) showBalance()`. One changed return value, and that's the end of your fingerprint check.
do: Hook a check in an app of your own, in the emulator from [[mlab|your lab]]. If you don't want to install Frida, do steps 1 and 2, then set a breakpoint on the `return` and change the value in the debugger. It teaches the same.
1. Make a new Android app called `com.example.lab` in Android Studio, and add this:
``` Kotlin
object Gate {
  @JvmStatic
  fun allowed(pin: String): Boolean {
    return pin == "4711"
  }
}
```
2. Add a text field and a button. The button shows "Balance: 8,200" if `Gate.allowed(...)` says yes. Try a wrong PIN: nothing happens.
3. Install Frida with `pip install frida-tools`, and look up its version with `frida --version`. From Frida's GitHub page, get `frida-server` in the **same version** for your emulator's processor. Unpack it, rename it to `frida-server` and start it:
``` In a terminal
adb root
adb push frida-server /data/local/tmp/
adb shell chmod 755 /data/local/tmp/frida-server
adb shell "/data/local/tmp/frida-server &"
```
4. Save this as `gate.js`. It replaces the answer of your own function:
``` JavaScript
Java.perform(() => {
  const Gate = Java.use('com.example.lab.Gate');
  Gate.allowed.implementation = function (pin) {
    console.log('asked with ' + pin);
    return true;
  };
});
```
5. Start your app with it, and type a wrong PIN. The balance appears:
``` In a terminal
frida -U -f com.example.lab -l gate.js
```
6. Now the repair. Take the balance out of the app. Send the PIN to a small server of yours, which returns the balance only for the right one. Run the same script again. The app says "yes" to itself and shows an empty screen.
q: With the second design, what does the attacker get if they replace the function's answer with "true"?
a: Nothing useful. The app goes on, but the key wasn't released, so the data stays encrypted and the server gets no valid signature. The "yes" was never the thing that opened the door. What opens it is something the app doesn't have, and a changed answer can't create it.
got: You look for yes-or-no checks in a review and can say what to put in their place.
ref: Frida: documentation | https://frida.re/docs/home/
ref: Frida on Android: setting it up | https://frida.re/docs/android/
ref: Android: biometrics with a cryptographic key | https://developer.android.com/identity/sign-in/biometric-auth?hl=en
ref: Apple: keychain items behind Face ID or Touch ID | https://developer.apple.com/documentation/localauthentication/accessing-keychain-items-with-face-id-or-touch-id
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
part: Encryption only moves the problem
You want to protect the login token, so you encrypt it. Now the token is safe, and you have a new secret: the key. Where does that go?
- **In the code?** Then it's in the app file, and everyone can [[mrev|read it there]].
- **In a file next to the token?** Whoever copies one file copies the other too.
- **Encrypted with a second key?** Now you have the same question for the second key.
You can go on like this forever. "It's encrypted" says nothing until you know **where the key is and who can use it**.
What you want is a strange kind of box: one that uses the key for you and never gives it to anybody. Not to other apps, not to you, not even to the system. Phones have such a box.
part: A computer inside the phone
On iPhones it's called the **Secure Enclave**: its own small processor with its own protected memory, separate from the main one. Apple built it to stay safe even if the kernel of iOS is broken into.
On Android you talk to a system service called the **Keystore**. Behind it is one of two things. Most phones have a **TEE** (trusted execution environment), a protected area of the main processor that runs its own tiny system. Some also have **StrongBox**, a separate security chip. It resists attacks better, but it's slower, and most apps don't need it.
All of them work in the same way. Your app says "make a key called `token`". The key is born inside. Your app gets only a name for it. To use it, you send data in and get a result back: encrypted, decrypted or signed. There's a command for "use the key". There's no command for "show me the key".
film: Copy everything, get nothing
P box 2,4 44x92 Mina's phone
t chip 6,20 36x18 token (encrypted)
H icon:key 10,56 28x36 key in hardware
C box 54,4 44x92 Other computer
~u chip 58,20 36x18 token (encrypted)
~w chip 58,60 36x18 where's the key?
> t hot; H hot :: The app stores its login token encrypted. The key was made inside the phone's secure hardware.
> t plain; H plain; u show bad :: Someone gets full access to the phone and copies all files of the app to their computer.
> w show hot; u plain :: To read the token there, they need the key. They look through all the copied files.
> w bad "not in any file"; H good "stays here" :: It isn't there. The hardware has no command to hand it out, so nobody could copy it.
> C dim; u dim; w hide; t bad "app opens it" :: On the phone itself it's different. With full control they can make the app use the key, as it does every day.
> t good "token expired" :: So copying is prevented, and misuse isn't. A token that's valid for only a few minutes limits that damage.
quiz: How does your app use a key that lives in the phone's hardware?
* It sends data in and gets a result back. :: The key works inside and never comes out.
- It reads the key and encrypts with it. :: There's no command for "show me the key".
- It asks the server for the key. :: The key is born in the phone and stays there.
part: Two halves: signing
For a token, one key that locks and unlocks is enough. For a payment you want something better: a proof that the **server** can check.
That's what a **key pair** is for, two keys that belong together. The **private** one stays in the hardware and makes signatures. The **public** one goes to your server and checks them. A signature fits exactly one text and one key pair. Change one digit of the amount, and the check fails. And the public half can't make signatures, so it's no problem if someone steals it from the server.
So the app registers once: it makes a pair and sends the public half, while the person is freshly logged in. Later, each important action comes with a signature. The server then knows: this phone, this amount, this receiver.
On iPhones, the usual key in the Secure Enclave is of a kind called P-256, made for signatures and key exchange. The key must be created there. You can't put an existing one in.
quiz: Someone steals the public half of the key pair from your server. What can they do with it?
- Sign payments :: Only the private half makes signatures, and it stays in the phone.
- Read the private half :: It was never on the server.
* Only check signatures :: The public half can't make any, so the theft is no problem.
part: Conditions, and what a finger does
When you create a key, you can attach conditions. The hardware enforces them, not your app.
- **Only while the phone is unlocked.** A good default for tokens.
- **Only after a fingerprint or face.** Either for a short time after the check, or for **each single use**. Take the second for payments.
- **Only on this phone.** The key isn't part of a backup.
- **Gone if the set of fingers changes.** A new finger means a new person might be holding the phone.
The picture of your finger never reaches your app or your server. The sensor sends it to the protected part. That compares it with a stored pattern, and if it matches, the key works. What you get is the result of the key's work.
The last condition is the default on Android for keys that only accept a fingerprint or face. On iOS you choose it with the flag `biometryCurrentSet`. Its sibling `biometryAny` keeps the key when fingers change.
film: The thief adds a finger
M icon:fingerprint 4,8 28x34 Mina
T icon:venetian-mask 4,56 28x34 Thief
P box 38,4 60x92 Mina's phone
s chip 43,20 50x18 screen locked
k chip 43,46 50x18 payment key: Mina's finger
a chip 43,72 50x18 app: can pay
> M hot; k hot :: Mina's app made a payment key. It works only with the fingers that the phone knew on that day.
> M plain; k plain; T hot; s bad "unlocked with PIN" :: A thief watched her type the PIN. Now they have the phone, and they can unlock it.
> s bad "new finger added" :: They can't use Mina's finger. But with the PIN they can add their own in the settings.
> T bad; a hot "app: pay 5,000?" :: Then they open the wallet and touch the sensor. The phone accepts their finger.
> k bad "key is destroyed"; T plain :: The key doesn't. The set of fingers has changed, so the hardware has made the key useless for good.
> a good "app: log in again" :: The app gets an error and asks for the full login. A PIN alone doesn't pay anything.
part: A worked example
The wallet signs payments. First the key, once, when the person switches the feature on:
``` Kotlin, Android 11 and later
val spec = KeyGenParameterSpec.Builder(
    "pay", KeyProperties.PURPOSE_SIGN)
  .setDigests(KeyProperties.DIGEST_SHA256)
  .setUserAuthenticationRequired(true)
  .setUserAuthenticationParameters(
    0, KeyProperties.AUTH_BIOMETRIC_STRONG)
  .build()
KeyPairGenerator.getInstance("EC", "AndroidKeyStore")
  .apply { initialize(spec) }
  .generateKeyPair()
```
`PURPOSE_SIGN` means that this key can sign and nothing else. The `0` means zero seconds: each signature needs a new touch. `AndroidKeyStore` is the important word. Without it, the key would be made in your app's memory.
Then a payment of 200 to Mina:
1. The server sends a fresh number, 8841, that it will accept once.
2. The app builds the text `pay|8841|200|mina` and shows the same facts on the screen.
3. The person touches the sensor. The hardware signs the text.
4. The server puts the text together itself, from the data it has, and checks the signature with the public half. Then it crosses out 8841.
What if someone changes 200 to 900 on the way? The signature doesn't fit. What if they send the same request again? 8841 is used up. What if they [[mhook|replace the app's answer]] with "yes"? There's no signature to send.
part: Common mistakes
- **Writing the key into the code.** You notice it by a text or a list of numbers next to the word `AES`. Let the Keystore or the Secure Enclave make it.
- **Asking for the finger, then using a key without a condition.** The key works without the finger too, so the dialog protects nothing. The condition belongs to the key.
- **Not expecting that a key can disappear.** People add fingers and change phones. If you don't catch the error, the app crashes at every start. Delete the old key and ask for a login.
- **Signing only "yes, I confirm".** Then the signature fits every payment. Sign the amount, the receiver and the fresh number.
ai: It encrypts data with a key that it writes into the code. That's a locked door with the key taped to it.
do: First see what a signature does, on your computer. Then make a key that a finger protects.
1. Play the phone. Make a key pair and sign a payment:
``` In a terminal
openssl ecparam -name prime256v1 -genkey -noout -out phone.pem
openssl ec -in phone.pem -pubout -out server.pem
printf 'pay|8841|200|mina' > pay.txt
openssl dgst -sha256 -sign phone.pem -out pay.sig pay.txt
```
2. Play the server. It has only `server.pem`, the public half:
``` In a terminal
openssl dgst -sha256 -verify server.pem \
  -signature pay.sig pay.txt
```
It says `Verified OK`. Now change 200 to 900 in `pay.txt` and run step 2 again. It says `Verification failure`.
3. Notice the weak point: `phone.pem` is a file. Anyone can copy it. That's what the hardware is for.
4. In an Android emulator, set a PIN and add a fingerprint in the settings. When it asks for a touch, run `adb emu finger touch 1`. Put the Kotlin code from above into a small app, and use the key with a fingerprint prompt.
5. Add a second finger in the settings (`adb emu finger touch 2`) and sign again. You get a `KeyPermanentlyInvalidatedException`. An emulator has no real secure hardware, but the rules are the same.
q: Someone copies all files of your app from a phone with full access. What can they do with a token that's encrypted with a hardware key?
a: On another machine, nothing. The file with the token is there, but the key stayed in the phone, and there's no command to get it out. On the same phone, with full control, they may be able to make the app or the hardware use the key. Copying is prevented, misuse isn't. That's why tokens should be short-lived.
got: You can explain why "encrypted" means nothing until you know where the key is.
ref: Android: the Keystore system | https://developer.android.com/privacy-and-security/keystore?hl=en
ref: Apple: protecting keys with the Secure Enclave | https://developer.apple.com/documentation/security/protecting-keys-with-the-secure-enclave
ref: Apple: the Secure Enclave | https://support.apple.com/guide/security/the-secure-enclave-sec59b0b31ff/web
ref: Apple: biometric security | https://support.apple.com/guide/security/biometric-security-sec067eb0c9e/web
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
what: Few apps are broken by clever attacks. Most leave things lying around:
- **Logs** with tokens and names, sent on to a crash service.
- **Backups:** on Android, much of your app's data is backed up by default.
- **Screenshots**, and the picture the app switcher takes when you leave.
- **Clipboard**, which the next app they open may read.
- **Notifications** on a locked screen.
- **Keyboards, caches and web views** that remember what was typed.
Go through this list for every screen that shows something private.
know: You've printed a whole response while hunting a bug. Is that line still in the release?
part: The copies nobody planned
You put the login token into secure storage, protected by a [[mkeys|key in hardware]]. Good. But is that the only copy?
The same token was in the answer to the login request. A line of yours wrote that answer into the log. The crash service sent the log to its server. A cache kept the answer in a file, and the file went into the backup. Now there are five copies, and four of them have no lock.
That's a **leak**: private data in a place where nobody planned to protect it. The attacker doesn't need to be clever. They look where people forget to look.
So don't ask only "is my storage safe?" Follow each private value from the moment it arrives, and count its copies.
part: Logs travel far
On Android, all apps write into one shared log. Normal apps can't read each other's lines there. But some apps that come with the phone can, and so can anyone who connects a cable while debugging is switched on.
The bigger problem is that your log doesn't stay on the phone. Crash libraries collect the last lines and send them to a company's server. Many people can open them there, and they're kept for a long time.
The safest fix doesn't depend on anyone's memory. Make the private class unable to print itself:
``` Dart
class Session {
  final String refreshToken;
  Session(this.refreshToken);

  @override
  String toString() => 'Session(hidden)';
}
```
Now even a careless `log.info('$session')` prints nothing useful. A `toJson()` still does, so never pass that to a log. In the release build, switch off everything below warnings.
film: One line, and where it goes
P box 2,4 44x92 Phone
C box 54,4 44x44 Crash service
t chip 6,20 36x12 token 7f3a
s chip 6,40 36x18 secure storage
l fill 6,68 36x18 log file
~r chip 58,20 36x18 report: token 7f3a
~U icon:users 60,56 32x36 40 readers
> t hot :: The person logs in, and the app gets a token.
> t plain; s good :: The app puts it into secure storage. So far everything is right.
> s plain; l bad "log: login ok, 7f3a" :: One line of code also writes the whole answer into the log, to help with a bug.
> C hot; r show bad :: A day later the app crashes somewhere else. The crash library sends the last log lines along.
> C plain; U show bad :: Now everyone who can open crash reports can read a working token. Nobody attacked anything.
> l good "log: login ok"; r good "report: login ok"; U plain :: The fix is one line: log that it happened, and never the object.
quiz: What keeps a login token out of the logs most safely?
* A class that can't print its secret :: Then even a careless log line shows nothing useful.
- A rule that nobody logs tokens :: Someone will forget it on a busy day.
- Deleting the logs once a week :: By then, the crash service has already sent them to its server.
part: Copies that the system makes
**Backups.** Android backs up almost all files of your app by default, to the person's own cloud account: databases, settings and other files. Only the cache folders and a folder called "no backup" are left out. That's friendly for a list of contacts and wrong for a login. Name what must stay behind, for the cloud and for the move to a new phone:
``` XML, for apps that target Android 12 or later
<data-extraction-rules>
  <cloud-backup>
    <exclude domain="sharedpref" path="login.xml"/>
  </cloud-backup>
  <device-transfer>
    <exclude domain="sharedpref" path="login.xml"/>
  </device-transfer>
</data-extraction-rules>
```
Files that were encrypted with a hardware key should stay out too. The key doesn't travel, so on the new phone the file is only an error.
On iOS, your files are part of the person's backup, except for the folders `Caches` and `tmp`. In the keychain, choose an access class that ends in `ThisDeviceOnly`. Such an entry is useless on another phone.
**The app switcher.** When your app leaves the screen, the system takes a picture of it, to show in the list of open apps. Whatever was visible is in that picture.
film: The picture you forgot
P box 2,4 44x92 Your app
S box 54,4 44x46 App switcher
c chip 6,22 36x18 code: 481 920
b chip 6,50 36x18 balance 8,200
~i chip 58,22 36x18 code: 481 920
T icon:venetian-mask 62,58 28x34 Thief
> c hot :: The app shows a login code and the balance. Then a call comes in, and the person leaves the app.
> c plain; i show hot :: In that moment the system takes a picture of the screen, for the list of open apps.
> i plain; c good "locked"; b good "locked" :: A minute later your app locks itself. You think that everything is hidden now.
> T hot; i bad :: Someone picks up the phone and opens the app switcher. The picture is still there, code and all.
> T plain; i good "your logo" :: The fix: when the app goes to the background, cover the private parts first. The picture then shows your logo.
quiz: Android backs up your app's files by default. What about a login token?
* Name it as something that must stay behind :: Only the cache folders and the "no backup" folder are left out by themselves.
- Android leaves it out by itself :: It can't know which of your files is secret.
- It should go along, for the new phone :: A file that a hardware key encrypted is only an error on another phone.
part: Places where people type and copy
- **Screenshots.** On Android, the window flag `FLAG_SECURE` blocks them, and also hides the window in the app switcher and in most screen sharing. On iOS you can't block a screenshot. You can cover the screen when the app goes to the background.
- **Clipboard.** Since Android 10, only the app in front and the keyboard can read it. Newer versions show a short message when an app does, and iOS 16 and later ask the person first. Still, a copied card number lies there. Offer "copy" only where people need it, and mark private text as sensitive on Android.
- **Keyboard.** It learns words in order to suggest them. For private fields, switch that off. In Flutter: `autocorrect: false`, `enableSuggestions: false` and `enableIMEPersonalizedLearning: false`.
- **Notifications.** They're readable on a locked phone. Write "You received money", without the amount and the name. On Android, `VISIBILITY_PRIVATE` hides the content until the phone is unlocked.
- **Caches and web views.** They keep answers, pictures and cookies as files. Your server can forbid it for private answers with the header `Cache-Control: no-store`.
part: A worked example
Mina logs out of the wallet and gives her old phone to her brother, without wiping it. What's still there? You try it on your own test phone: use the app for five minutes as "Mina", log out, and search all its files for the name. Five hits:
1. `cache/http/3f2a`: the full answer with her last payments. *Fix:* `no-store` on the server.
2. `shared_prefs/form.xml`: her email, remembered for the login field. *Fix:* delete it at logout.
3. `files/receipt_8841.pdf`: a receipt she shared once. *Fix:* write it to the cache folder, and delete it after sharing.
4. `databases/wallet.db`: the payments, because logout only deleted the token. *Fix:* delete the whole database.
5. `app_webview/Cookies`: still logged in on the help page. *Fix:* clear the cookies.
Not one of these is an attack. Together they're her whole financial life. After the fixes you search again and find one file: the language setting. That may stay.
part: Common mistakes
- **"Logout deletes the token, so we're done."** The token was the smallest part. Write one function that removes everything belonging to the person, and test it with a search.
- **Logging only in debug mode, but with a library that logs everywhere.** Network libraries often have their own logging switch. Look at the output of a **release** build.
- **Setting `allowBackup="false"` and forgetting about it.** On some phones the direct transfer to a new device still copies the data. List the exclusions as shown above.
- **Blocking all screenshots.** People need pictures of receipts, and support needs them too. Protect the few screens where it counts.
ai: It logs the full request and response "for easier debugging". It's its favourite habit.
do: Hunt for your own leaks. You need an Android emulator and a debug build of your app. Replace `com.example.wallet` with its name.
1. Use the app for five minutes. Log in as "Mina", open every screen, send an amount such as 4711.
2. Search the log. `eyJ` is how many login tokens begin:
``` In a terminal
adb logcat -d | grep -iE "mina|4711|eyJ"
```
3. Search all private files. Each line in the answer is a file with a hit:
``` In a terminal
adb shell "run-as com.example.wallet \
  grep -rlE 'Mina|4711|eyJ' ."
```
4. Log out and repeat step 3. The list should be empty now.
5. Log in again and test the backup. These lines use a test storage on the emulator itself, with no account:
``` In a terminal
adb shell bmgr enable true
adb shell bmgr transport \
  com.android.localtransport/.LocalTransport
adb shell bmgr backupnow com.example.wallet
adb uninstall com.example.wallet
```
Install the app again and open it. Still logged in? Then your token travels with the backup. Exclude it and try again.
6. Leave a private screen with the home button, open the app switcher, and look at the picture.
q: Should you block screenshots in the whole app?
a: Only where it counts: codes, full card numbers, recovery words. People take screenshots of receipts for good reasons, and blocking them makes honest people angry, while a thief can photograph the screen with another phone. On Android a window flag does it. On iOS you can cover the screen when the app leaves the foreground.
got: You can list what your app leaves on a phone after logout, and it's almost nothing.
ref: OWASP MASVS: storage | https://mas.owasp.org/MASVS/05-MASVS-STORAGE/
ref: Android: what auto backup includes | https://developer.android.com/identity/data/autobackup?hl=en
ref: Android: private data in logs | https://developer.android.com/privacy-and-security/risks/log-info-disclosure?hl=en
ref: Apple: what the app switcher shows | https://developer.apple.com/documentation/uikit/preparing-your-ui-to-run-in-the-background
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
part: Why there are two tokens
After login, the server needs to recognise you in each request. Sending the password every time would mean storing it. So the server gives the app a **token**, a long random or signed text that says "this is Rima's session".
Whoever has the token can act as Rima. That's a conflict: a short life limits the damage of a theft, and a long life saves her from logging in every hour.
Two tokens solve it. The **access token** goes with each request and lives for minutes. The **refresh token** lives much longer, goes only to the login server, and buys new access tokens. Keep it in the protected storage from [[mkeys|keys in hardware]].
quiz: Why does the access token live only for minutes?
- To save space on the phone :: It's only a short text. Its size isn't the problem.
* To limit the damage if it's stolen :: Whoever has it can act as you, but not for long. The refresh token buys new ones.
- To make people log in more often :: That's what the refresh token prevents.
part: Logging in through the browser
OAuth is the common standard for logging in at one place and getting tokens for another. Its rules for apps say: use the system's browser, not a web view of your own. Your app could read every key typed into its own web view, so people would have to trust each app with their password.
Android offers a **Custom Tab** for this, and iOS has `ASWebAuthenticationSession`. Both look like part of your app, but your code can't look inside.
After login, the browser returns to your app through a link that carries a short **code**. The app exchanges the code for tokens.
part: PKCE: a stolen code is useless
Another app might catch that link. **PKCE** (say "pixy") protects the exchange:
1. Your app invents a random secret, the **verifier**, and keeps it.
2. It sends only a **hash** of it with the login request. A hash is a fingerprint: easy to compute, practically impossible to turn back.
3. When your app exchanges the code, it shows the verifier. The server computes the hash and compares.
A thief has the code but not the verifier. The server refuses.
quiz: Another app catches the link with your login code. Why is the code useless there?
* The thief doesn't have the verifier. :: Only your app knows that secret. Without it, the login server refuses.
- The code is encrypted. :: It's readable. Something else is missing.
- The browser takes the code back. :: The browser has done its part once the link is on its way.
part: One refresh at a time
Many servers use **rotation**: each refresh returns a new refresh token, and the old one stops working. If an old one appears again, two parties must have it, and one may be a thief. The server can't tell which, so it ends the whole session.
Now your own app can look like the thief.
film: How an app steals from itself
A box 2,4 42x92 Your app
S box 56,4 42x92 Login server
a chip 6,22 28x18 request 1
b chip 6,62 28x18 request 2
t chip 62,42 30x18 valid: R1
> a hot; b hot :: Two requests fail together, because the access token is too old. Both know refresh token R1.
> a 62,20 hot "refresh with R1"; b plain :: The first one asks for a new token.
> a 6,22 good "got R2"; t good "valid: R2" :: It works. The server now accepts only R2.
> b 62,64 hot "refresh with R1" :: The second request doesn't know that. It sends R1 again.
> b bad; t bad "session ended"; a bad "logged out" :: A used token looks like theft. The server ends the session, and an honest person has to log in.
> a good "one refresh"; b 6,62 good "waits for it"; t good "valid: R2" :: The cure: the first request refreshes, and all others wait for the same result.
part: A worked example
A wallet's home screen sends five requests. The access token ran out during lunch, so all five get the answer 401, "not logged in".
- The first starts a refresh and stores the running `Future` in one shared place.
- The other four find it there and wait for it.
- The answer arrives. The app saves the new refresh token **first**, then all five repeat their request, **once**. A second 401 is an error, not a reason for a loop.
If the refresh gets no answer, the login stays, and the screen shows saved data. If the server says `invalid_grant`, the token is no longer valid, and only then does the login page appear.
On logout, the app asks the server to revoke the tokens, and deletes the tokens, the database and the cached pictures of that person. If there's no network, it deletes locally anyway.
part: Common mistakes
- **Putting a client secret into the app.** Anyone can take it out, as in [[mrev|taking an app apart]]. An app can't keep a secret that's the same for everyone. That's why PKCE makes a new one for each login.
- **Two places that refresh.** A background task with its own HTTP client doesn't know your lock. Send all requests through one client.
- **Treating every failed refresh as a logout.** People in lifts and tunnels lose their session.
- **Writing tokens to the log.** Logs end up in crash reports. Remove the `Authorization` header before logging.
ai: It puts a refresh into each request's error handler. Five requests fail together, five refreshes start, four of them with a used token.
do: Build the lock and check the PKCE hash. You need only a computer with Dart.
1. Save this as `refresh.dart`:
``` Dart
Future<String>? running;
int count = 0;
Future<String> refresh() async {
  count++;
  await Future.delayed(const Duration(seconds: 1));
  return 'token $count';
}
Future<String> fresh() => running ??=
    refresh().whenComplete(() => running = null);

void main() async {
  await Future.wait([for (var i = 0; i < 5; i++) fresh()]);
  print('refreshes: $count');
}
```
2. Run `dart run refresh.dart`. You'll see `refreshes: 1`. The `??=` starts a refresh only if none is running.
3. In `main`, change `fresh()` to `refresh()` and run it again. You'll see `refreshes: 5`. With rotation, four of them would look like theft.
4. Make the hash of the example verifier from the PKCE standard:
``` In a terminal
printf %s dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk \
  | openssl dgst -sha256 -binary | openssl base64 \
  | tr '+/' '-_' | tr -d =
```
The result starts with `E9Melhoa2Ow`.
5. In your own app, on a test server, set the access token to 30 seconds. Wait a minute, open a screen with several requests and count the refreshes in the server's log. The right number is one.
q: The refresh fails because there's no network. Do you log the person out?
a: No. A missing network says nothing about the token, which is probably still good. Only a clear answer from the server that the token isn't valid ends the session. For anything else, keep the login, show saved data and try again later. Otherwise every tunnel is a logout.
got: Nobody is ever logged out by a bad network or by two requests at once.
ref: OAuth 2.0 for native apps, RFC 8252 | https://www.rfc-editor.org/rfc/rfc8252.html
ref: OAuth security best practice, RFC 9700 | https://www.rfc-editor.org/rfc/rfc9700.html
ref: PKCE, RFC 7636 | https://www.rfc-editor.org/rfc/rfc7636.html
sim: refresh

== mpin | 4 | TLS on a phone, and pinning
what: TLS proves that you're talking to the right server, if the phone checks the certificate properly. It does by default. Most real holes come from someone **switching the check off** for a test server and forgetting about it.
**Pinning** goes further: the app accepts only certificates or keys it knows. That stops a wrongly issued certificate and makes watching the traffic harder.
But it has a price: change your key without a plan, and **every installed app stops working**, and you can't reach them. Android's own guide advises against it for most apps.
Always include a **backup key**, and a way out.
know: A proxy shows your app's traffic only after you've made the phone trust it. That's the check at work.
part: What TLS proves
On a café's Wi-Fi, your request passes through equipment that you don't know. Someone there could read it, change it, or pretend to be your server. **TLS** is the protection behind `https`. It encrypts the connection, and it checks who's at the other end.
For that, the server shows a **certificate**: a document that says "this public key belongs to wallet.example", signed by a **certificate authority**, or CA. The phone comes with a list of CAs that it trusts.
A **public key** is the open half of a pair. The secret half stays on the server. The server proves that it has the secret half, so copying the certificate doesn't help anyone.
part: How the check gets lost
The phone checks three things: is the signature from a trusted CA, is the name right, and is the date valid? If one fails, the connection ends before your data is sent.
A test server often has a certificate that no known CA signed. The app shows an error, and somebody finds this "solution":
``` Dart, never do this
client.badCertificateCallback = (cert, host, port) => true;
```
It says "accept everyone", for every server. If it reaches the store, anyone on the same Wi-Fi can stand in the middle. The right way is to give the test server a proper certificate, or to trust your own test CA in debug builds only. On Android, the network security configuration, a settings file in your app, has `debug-overrides` for that. For Dart's own HTTP client, add the test CA to its `SecurityContext`, also only in debug builds.
quiz: Your test server has a certificate that the app rejects. What do you do?
* Trust a test CA in debug builds only :: The version in the store still checks everyone properly.
- Accept every certificate until the release :: If that reaches the store, anyone on the same Wi-Fi can stand in the middle.
- Use plain `http` for the tests :: Then the tests skip the very part that protects your users.
part: What pinning adds
Your phone trusts many CAs. If one is tricked into signing a certificate for your domain, the normal check says yes. **Pinning** adds a question: is this one of the keys that **I** know?
The app contains a **pin**, a hash of the server's public key. Pin the key, not the whole certificate: a certificate is replaced regularly, but it can keep the same key.
Android reads pins from the network security configuration, and iOS from `NSPinnedDomains` in `Info.plist`. Dart's own HTTP client brings its own TLS, so don't expect these files to cover it. Test it.
part: The price
A pin is baked into each installed app. Your server's key isn't. When the two no longer match, the app does what you told it: it refuses.
film: The day the key changes
P box 2,4 40x92 Installed app
S box 58,4 40x92 Your server
p chip 6,24 32x18 pin: key A
~q chip 6,60 32x18 pin: key B
k chip 62,24 32x18 key A
> p good; k good :: The app knows key A, and the server shows key A. They connect.
> p plain; k hot "key B" :: The server gets a new key. Every browser accepts it, so nobody notices anything.
> p bad; k bad :: The app compares. Key B isn't on its list, so it hangs up.
> P bad "App locked out" :: It can't even download a new list from this server. Only an update from the store helps, and many people install it late.
> P plain "Installed app"; p plain; q show good; k good :: With a backup, it goes differently. Key B was in the app long before the change, so the app connects.
> p hot "pin: key C" :: Then the next version replaces A with C, the new backup. There's always one key in reserve.
quiz: You pin one key and later change the server's key. What do the installed apps do?
- They load the new pin by themselves. :: The pin is baked into the app. New pins need an update.
* They refuse to connect. :: They do what you told them. That's why you always include a backup key.
- They connect and show a warning. :: A failed pin ends the connection.
part: A worked example
A wallet pins two keys. Key A is in use. Key B was created at the same time, and its secret half lies offline in a safe.
Key A leaks. The team puts key B on the server the same day. All installed apps connect, because they already know B. The next version contains B and a new backup, C.
On Android, the team also gave the pins an expiry date. That's optional. After it, the app falls back to the normal TLS check. That's the way out for old versions nobody updates: less protection, but no outage.
The app also reports failed pin checks through a second, unpinned address. Without that, you'd see only silence.
part: Common mistakes
- **One pin, no backup.** A lost or leaked key then means a dead app. Two is the minimum.
- **Pinning a key you don't control.** Your hosting provider may change it without asking. Then don't pin.
- **Trusting pinned requests.** The phone's owner can remove the check, as you saw in [[mhook|changing an app while it runs]]. The server must still check each request.
- **Never testing the failure.** Put a wrong pin into a debug build and see that the connection fails. If it doesn't, your pin isn't used at all.
ai: It answers a certificate error with code that accepts every certificate. The error is gone, and so is the protection.
do: Play through a pin from the terminal. You need only `openssl` and `curl`.
1. Get the pin of a public site:
``` In a terminal
openssl s_client -connect example.com:443 \
  -servername example.com </dev/null 2>/dev/null \
  | openssl x509 -pubkey -noout \
  | openssl pkey -pubin -outform der \
  | openssl dgst -sha256 -binary | openssl base64
```
You'll see 44 characters that end in `=`. That's the hash of the public key.
2. Connect with it. Replace `PIN` with your result. The page's HTML appears:
``` In a terminal
curl --pinnedpubkey "sha256//PIN" https://example.com
```
3. Change the first letter of the pin and repeat. `curl` refuses, although the certificate is fine. That's what a locked-out app feels.
4. See the normal check at work. This fails, because no trusted CA signed the certificate:
``` In a terminal
curl https://self-signed.badssl.com
```
5. Search your own project for the dangerous switch. Each hit needs a reason, and none may reach a release build:
``` In a terminal
grep -rnE "badCertificateCallback|TrustManager" lib android ios
```
q: Does pinning stop the owner of the phone from reading your traffic?
a: No. The check runs in the app, on a phone that the owner controls. They can switch it off with a tool such as Frida or change the app itself. Pinning protects honest people from others on the network path. Against the owner it's only a speed bump, so the server must still check what each account may do.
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
part: A link is input from a stranger
Your app has a front door: someone taps the icon, logs in and moves from screen to screen.
A **deep link** is another way in. It opens one screen directly, for example from an email. That's useful, but now someone else picks the screen and fills in the values. It may be your newsletter. It may be a web page made to harm your user, or another app on the phone.
People often trust a link because it "comes from the system". The system only delivers it. It doesn't check what it says.
part: Who gets the link?
A **custom scheme** is a prefix of your own, such as `wallet://`. Your app tells the system that it handles it. Nobody owns such a name, so another app can say the same. Android may then ask the user which app to open. On iOS, it isn't defined which one gets it.
A **verified link** uses a normal web address instead, such as `https://wallet.example/pay`. It needs proof from both sides:
1. Your app names the domain in its settings.
2. The website has a file that names the app. On Android (App Links), it's `/.well-known/assetlinks.json`, with the fingerprint of the key that signs your app. On iOS (Universal Links), it's `/.well-known/apple-app-site-association`, with your team and app id.
3. The system compares the two. A hostile app can write your domain into its settings, but it can't put a file on your website.
quiz: Why can another app catch a link that starts with `wallet://`?
* Nobody owns such a prefix. :: Any app can register it. A verified link needs proof from your website.
- It has broken into your app. :: It doesn't need to. The system hands it the link.
- The link isn't encrypted. :: The problem isn't who can read it. It's who receives it.
part: What the link may do
A verified link reaches the right app. That says **nothing** about who wrote it. Anyone can put `https://wallet.example/pay?to=X&amount=500` into a message.
So treat its content by three rules:
- **Check the values.** Is the amount a positive number? Does the id have the right form? Unknown paths lead to the home screen.
- **Keep the order.** If the screen needs a login, the link waits until after it. Then the server checks whether this person may see the record.
- **Suggest, never act.** A link may fill in a form. Paying, deleting or changing a setting needs a tap from a person who sees what will happen.
quiz: Someone opens a link with a receiver and an amount of 500. What may your app do?
- Pay, because the link is verified :: That says which app gets the link. It says nothing about who wrote it.
- Pay, if the person is logged in :: The person has only tapped a link. They haven't agreed to a payment.
* Fill in the form and wait for a tap :: A link may suggest. Paying needs a person who sees what will happen.
part: The other doors on Android
An Android app consists of parts: screens (**activities**), background workers (**services**), receivers of messages and providers of data. Each can be **exported**, which means that other apps may start it directly. For parts that react to outside messages, newer Android versions make you write `android:exported` as true or false yourself.
An exported screen can be opened without passing through the ones before it.
film: The side door past the login
o chip 2,20 24x18 other app
A box 34,4 64x92 Your app
l chip 38,20 26x18 login check
d chip 38,66 26x18 exported: yes
s chip 70,66 24x18 transfer screen
> o hot; l hot :: Someone enters through the front door. The login check comes first.
> o 2,66; l plain; d hot :: But the transfer screen is exported as well. Another app may start it directly.
> s bad "open, no login" :: It opens, and the login check never ran. It stood at a different door.
> d good "exported: no"; s plain "transfer screen"; o bad "refused" :: Close the door, and the system itself refuses the call.
> o hot "web link"; d hot "link door" :: Links need one open door. Let every link arrive at the same place in your code.
> o plain; d plain; l good; s good "form, waits" :: From there, it goes through the login check. The form is filled in and waits for a person.
part: A worked example
A wallet accepts `https://wallet.example/pay?to=X&amount=500`. This function is the only place that reads links:
``` Dart
PayDraft? readPayLink(Uri u) {
  if (u.scheme != 'https') return null;
  if (u.host != 'wallet.example') return null;
  if (u.path != '/pay') return null;
  final to = u.queryParameters['to'] ?? '';
  final amount =
      int.tryParse(u.queryParameters['amount'] ?? '');
  if (!RegExp(r'^\d{6,12}$').hasMatch(to)) return null;
  if (amount == null || amount <= 0) return null;
  return PayDraft(to, amount);
}
```
The first three lines check the address, the rest the values. The result is called a **draft**, because it pays nothing. After the login, the app shows the receiver's name **from the server**, not from the link, and asks for the PIN.
part: Common mistakes
- **Comparing the start of the text.** `startsWith('https://wallet.example')` also accepts `https://wallet.example.evil.test`. Take the address apart with `Uri` and compare the whole host.
- **Trusting verification for the content.** It proves where the link goes, not who wrote it.
- **Exporting a screen for a test.** It stays open in the release.
- **Putting secrets into links.** Links end up in histories and logs. Send a one-time code that's worthless on its own.
ai: It handles a link by doing what it says. It doesn't ask who sent it.
do: Knock on your own doors. Use a debug build on an Android emulator. Replace `com.example.wallet` and the addresses with your own.
1. Find the open parts:
``` In a terminal, in your project
grep -n -B3 'exported="true"' \
  android/app/src/main/AndroidManifest.xml
```
The start screen has to be there. Each other hit needs a reason. Libraries can add more, which you'll see in Android Studio under "Merged Manifest".
2. Send a hostile link. Both kinds of quotes are needed, because of the `&`:
``` In a terminal
adb shell 'am start -a android.intent.action.VIEW \
  -d "https://wallet.example/pay?to=X&amount=-5" \
  com.example.wallet'
```
The app should show its home screen or a clear message. A crash or a filled-in form is a finding.
3. Repeat it with no amount, with a very long text, and while logged out. No private screen may appear, not even for a moment.
4. Ask the system whether your domain is verified:
``` In a terminal
adb shell pm get-app-links com.example.wallet
```
`verified` beside the domain is right. Anything else means that the file on the website is missing or doesn't match the key of this build.
5. On an iOS simulator, send links with `xcrun simctl openurl booted "wallet://pay?to=X"`.
6. Fix what you found: set `exported` to false, and move all link handling into one checked function.
q: Why shouldn't a login code come back through a custom scheme alone?
a: Because nobody owns a custom scheme. Another app can register the same one and receive the code. A verified link prevents that, since only the app named on your website gets it. PKCE is the second lock: a caught code is worth nothing without the secret that belongs to it, and that never left your app.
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
part: Why apps contain browsers
Terms and conditions, a help page, a campaign: such content changes often. Putting it on a website and showing it inside the app saves a release. The part that shows it is a **web view**, a browser without the usual frame.
There's no address bar, so a person can't see which site they're on. They trust the page because they trust your app. And your app has full power over the page: it can read what's typed there and run scripts in it.
part: The bridge
A web page normally can't touch the phone. It's locked into the browser's own sandbox. Sometimes you want a small opening, such as a "Done" button on the page that closes the screen.
For that, you add a **bridge**: a named object that JavaScript on the page can call, with a function in your app behind it. In Flutter it's a JavaScript channel, on Android a JavaScript interface, and on iOS a message handler.
So text from a web page now starts code that has your app's rights. The bridge is a door in the wall of the browser's sandbox.
part: Which page is calling?
You think of the bridge as belonging to **your page**. It belongs to the **web view**. Whatever is loaded there can use it.
film: The bridge stays when the page changes
A box 2,4 96x92 Your app
W box 5,18 42x74 Web view
p chip 9,46 34x18 your page
b chip 51,46 20x18 bridge
n chip 75,46 20x18 login token
> p good; b good :: Your own page asks the bridge for the login token. That's what you built it for.
> p hot "link tapped"; b plain :: Then someone taps a link, or your page redirects to another address.
> p bad "stranger's page" :: The web view follows. There's no address bar, so nobody notices. The bridge is still there.
> b bad; n bad :: The new page calls the same function and gets the same token.
> p bad "refused"; b good "asks who"; n plain :: Better: the app blocks foreign addresses, and the bridge checks who's calling.
> p bad "your page, hacked"; b good "tiny jobs"; n good "stays here" :: Even your own page can be hacked. So a good bridge can't hand out the token at all.
quiz: Who can use the bridge in your web view?
- Only your own page :: It feels that way, but the bridge doesn't belong to the page.
* Whatever is loaded there :: One redirect, and a stranger's page holds your bridge.
- Only your app's code :: The bridge exists so that a page can call your app.
part: Four locks
1. **Addresses.** Check each navigation and allow only your own hosts, with `https`. Open everything else in the system browser, where people see the address.
2. **Settings.** Turn JavaScript off if the page doesn't need it. Keep access to local files off, or a script might read your app's private folder.
3. **The caller.** On Android, `addWebMessageListener` takes a list of allowed origins. The older `addJavascriptInterface` puts its object into **every frame**, including an advert from someone else inside your page. On iOS, the message tells you the origin of the frame that sent it.
4. **Tiny functions.** Offer `close()` or `openReceipt(id)`, and check the values. Never offer "run this command" or "give me the token".
The fourth lock matters most, because it still holds when the others fail. One way they fail is **XSS**: a hole in a website through which an attacker's script runs as part of the real page. The address is then yours, and the script isn't.
quiz: Which function may a bridge offer?
* `close()` :: It's tiny and harmless, even if a stranger's script calls it.
- `getToken()` :: A script on the page could then act as your user.
- `run(command)` :: That gives the page everything your app can do.
part: A worked example
A wallet shows an offers page. The page wants to start a payment, so the first version has `callNative('pay', {to, amount})`, and it pays.
A comment field on the offers page has an XSS hole. A stranger's comment contains a script, and everyone who opens the page in the app pays the stranger. The address was right the whole time.
The second version has one function, `suggestPayment(offerId)`:
- The app accepts only a number and asks **its own server** what the offer costs and who gets the money.
- It opens the normal payment screen, outside the web view, with the usual PIN.
- The page never sees a token. It gets no answer except "opened".
The same hole now lets an attacker open a payment screen. That's annoying, and nobody loses money.
part: Common mistakes
- **Checking only the first address.** Redirects and links come later. Check each navigation. On Android, forms sent with POST don't pass through that callback, so the bridge needs its own check.
- **Testing addresses with "contains".** `https://evil.test/?wallet.example` contains your name. Compare the host exactly.
- **Logging in inside a web view.** Use the system browser, as in [[mtoken|login and refresh]].
- **Leaving debugging on.** With web debugging enabled in a release, a connected computer can look into the page. Turn it on in debug builds only.
ai: It offers `callNative(name, args)` to the page, because one general function is elegant. For an attacker it's a remote control.
do: Break into your own web view. You need a Flutter test app with the `webview_flutter` package and an Android emulator.
1. Create a controller with a rule and a bridge, and show it with `WebViewWidget(controller: web)`:
``` Dart
bool allowed(String url) {
  final u = Uri.parse(url);
  return u.scheme == 'https' && u.host == 'example.com';
}
final web = WebViewController()
  ..setJavaScriptMode(JavaScriptMode.unrestricted)
  ..setNavigationDelegate(NavigationDelegate(
    onNavigationRequest: (r) => allowed(r.url)
        ? NavigationDecision.navigate
        : NavigationDecision.prevent))
  ..addJavaScriptChannel('App',
      onMessageReceived: (m) => print('asked: ${m.message}'))
  ..loadHtmlString(page);
```
2. Use this as the hostile page:
``` Dart
const page = '''
<a href="https://example.org">other site</a><br>
<a href="https://example.com.evil.test">fake</a>
<script>App.postMessage("giveToken")</script>
''';
```
3. Start the app. The console shows `asked: giveToken`. The page needed no permission, only the bridge's name.
4. Tap both links. Nothing should load. Now change the rule to `url.startsWith('https://example.com')`. The fake address gets through: you'll see an error page, because the site doesn't exist, but the web view tried.
5. Defend: put the exact rule back, and answer only known messages, such as `close`. Then remove the channel and set `JavaScriptMode.disabled`. The message is gone.
6. Search your real app for `addJavaScriptChannel`. For each hit, write down what a stranger's script could do with it.
q: Your own site is the only one allowed, but it has an [[../xss|XSS]] hole. What can the attacker do in the app?
a: Everything the bridge offers, as your page. The attacker's script runs inside the real page, so the address is right and the list of allowed addresses doesn't help. That's why the bridge must be harmless on its own: it hands out no token, checks each value, and starts no payment without a confirmation on a native screen.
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
part: The question your server can't answer
Your server sees a request with a valid login token. But any program can send the same bytes: a script on a laptop, or a changed copy of your app.
You could put a secret into the app to prove that it's real. The attacker takes it out, as in [[mrev|taking an app apart]]. You could let the app check itself. The attacker changes the check, as in [[mhook|changing an app while it runs]].
Both fail for the same reason: you ask the thing you doubt. You need a witness that the attacker doesn't control.
part: The witness
**Attestation** means that someone else vouches for the app, in a signed statement. A **signature** is a proof made with a secret key. Anyone with the public key can check it, and nobody without the secret can fake it.
- **Android: Play Integrity.** Your app asks Google Play for a token. In it, Google says whether it knows this app version, whether the phone passes its checks, and whether the person got the app from Play. Your server has the token decoded and reads the result.
- **iOS: App Attest.** Your app creates a key in the Secure Enclave, the protected chip. Apple certifies once that the key belongs to a genuine copy of your app. Later, the app signs important requests with it, and your server checks the signature and a counter.
In both cases, the app only **carries** the statement. The server judges it.
quiz: Who judges the statement about your app?
* Your server :: It reads the result or checks the signature, and then it decides.
- The app itself :: It only carries the statement. The attacker could change its answer.
- The phone :: It helps to make the statement, but it belongs to the person you're not sure about.
part: Why each statement needs a number
A signed statement stays correct forever. So an attacker could get one from a real phone and send it with a thousand false requests. That's a **replay**.
The cure is a **challenge**: a fresh random number from your server that must appear inside the statement, and that counts only once.
film: The statement that works only once
A box 2,4 28x92 App
V box 36,4 28x92 Vendor
S box 70,4 28x92 Server
n chip 72,20 24x18 number 5521
~t chip 38,46 24x18 signed: 5521
~c chip 4,72 24x18 script's copy
> n 4,20 hot :: The app wants to send money. Your server answers with a fresh number.
> n 38,20 :: The app passes the number to the vendor, which is Google or Apple, and asks for a statement.
> n hide; t show good :: The vendor's system checks the app and the phone. Then it signs a statement with the number inside.
> t 72,46 :: The app carries it to your server. The signature is right, and 5521 is waiting to be used. Accepted.
> t plain "5521 is used"; c show bad :: But a script has kept a copy of the statement. It wants to send it with its own request.
> c 72,72 bad "refused" :: The signature is still genuine, but the number was used. An old statement is worth nothing.
part: What it proves, and what it doesn't
A good result says: this was probably your real app, on a healthy phone. It doesn't say that the **person** is honest. A thief with a stolen phone passes. So does a room full of real phones, operated by hand.
A bad result isn't proof of an attack either. Some honest people have old phones, phones without Google services, or a system they installed themselves.
So don't build a wall from it. Use it as one signal, together with the amount, the history and the usual place.
quiz: A phone fails the check. What does your server do?
- Block the account, to be on the safe side :: Some honest people have old phones, or phones without Google services.
* Ask for an extra step before risky actions :: A failed check means "unclear", not "guilty". It's one signal among several.
- Ignore it :: It's still a signal, together with the amount and the history.
part: A worked example
A wallet has three results and three actions. These are example rules:
- **Look at the balance:** always allowed. An unclear result is only written down.
- **Send 20:** allowed if the result is fine or unknown. If it's bad, the app asks for the PIN again.
- **Send 900:** allowed if fine. If unknown, one more step, such as a confirmation on a known device. If bad, the payment waits for a check.
Before switching this on, the team only records the results for a while. They see that 2 in 100 honest customers get "bad". With a hard block, they'd have locked out 2,000 of 100,000 people to stop a few attackers.
The statement also covers **what** is being sent: the app includes a hash, a fingerprint, of the receiver and the amount. Nobody can move a good statement to another payment.
part: Common mistakes
- **Judging the result in the app.** The attacker changes one "if". Send the statement to the server and decide there.
- **Treating "no answer" as "bad".** An outage at the vendor then becomes yours. Give "unknown" its own rule.
- **Asking for each request.** Play Integrity has a daily limit by default. Ask for the actions that matter.
- **Replacing other checks with it.** The server must still check whether this account may do this. A real app can carry a hostile request.
ai: It checks the result in the app and closes the app when it's bad. The check belongs on the server, because the app is what you doubt.
do: Build the server's side of the decision. You need only Dart. The vendor's answer is played by plain values.
1. Save this as `attest.dart`:
``` Dart
final open = <int>{5521, 5522};

String decide(int number, String result, int amount) {
  if (!open.remove(number)) return 'refuse: replay';
  if (amount < 50) return result == 'bad' ? 'PIN' : 'allow';
  if (result == 'fine') return 'allow';
  return result == 'bad' ? 'hold' : 'ask for one more step';
}

void main() {
  print(decide(5521, 'fine', 900));
  print(decide(5521, 'fine', 900));
  print(decide(5522, 'unknown', 900));
}
```
2. Run `dart run attest.dart`. You'll see `allow`, then `refuse: replay`, then `ask for one more step`. The second call was a perfect copy of the first. Only the used number gave it away.
3. Change `remove` to `contains` and run it again. The copy is allowed. That's the replay hole.
4. Write the same rules for three actions of your own app, each with fine, unknown and bad.
For the real thing you need an app in the Play Console, or an Apple developer account and a real iPhone. Start by recording results only, and block nothing until you know your numbers.
q: Two percent of your honest users have phones that fail the check. What do you do?
a: Don't lock them out. A failed check means "unclear", not "guilty". Allow low-risk actions, ask for an extra step for risky ones, and watch what these phones do. Two percent is probably far more people than you have attackers, so a hard block mostly hits honest users.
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
part: A question to a person
Your app runs in a box, and the camera, the location and the contacts are outside. To reach them you need a **permission**. The dialog belongs to the system. You choose only the moment, and on iOS one sentence that gives the reason.
So the person sees your app's name and a question. They decide in a second, and they decide by one thing: does this make sense **right now**? After a tap on "scan", the camera makes sense. At the first launch, nothing does.
part: You have very few chances
If every app could ask forever, people would give in. So the systems count.
- **Android:** if someone taps "Deny" more than once for the same permission, the system shows no dialog any more. Your request fails at once.
- **iOS:** the dialog appears the first time only. After a "no", every further try fails silently.
From then on, only the person can change it, in the system settings. A yes isn't forever either. People can take it back there, and Android can remove it from apps that weren't opened for a long time. So check each time before you use it, and never save "allowed" yourself.
part: The best permission is none
Often you don't need access to everything. You need **one thing**, once. For that, the system offers a **picker**: a window that belongs to the system, not to you. It shows all photos to the person, and gives your app only the chosen one. No dialog is needed.
film: One photo, without the key to all
A box 2,4 34x92 Your app
S box 42,4 56x92 The system
p chip 48,20 20x14 photo 1
q chip 72,20 20x14 photo 2
r chip 48,40 20x14 photo 3
K icon:shield 72,56 20x36 Picker
> A hot :: Someone wants to send a receipt. Your app needs one picture. All pictures are on the system's side.
> A plain; K hot :: You open the picker. It looks like a part of your app, but it runs outside it, and you can't see into it.
> q hot :: The person sees all their photos and taps one. Your app doesn't learn what else was there.
> q 9,40 good; K plain :: Only this photo comes to you. There was no dialog and nobody had to trust you.
> p dim; r dim; A good :: You never held the others, so a leak in your app can't expose them. That's the safest kind of access.
part: Ask for less, and later
If there's no picker, look for a smaller question. A list of nearby shops works with the **approximate** location, and both systems let people give only that. So your app must cope with it anyway.
Then wait for the moment. If the reason isn't obvious, say it first in your own words, in one sentence, with a real "not now". That costs you nothing, while a "no" in the system's dialog uses up a chance.
part: A worked example
In a wallet, someone taps "Scan to pay".
1. The app checks the permission. It was never asked, so the system's dialog appears.
2. The person says no. The app doesn't argue. It opens the field for typing the number, and the payment works.
3. A week later they tap "Scan" again. On Android the dialog may come once more. On iOS it can't.
4. Now the app says: "Scanning needs the camera. You can turn it on in the settings." Below are two buttons: "Open settings" and "Type the number".
Nobody is stuck at any step. That's also a defence: an app that works without a permission is never tempted to demand it.
part: Common mistakes
- **Everything at the first launch.** You use up your chances before people know what the app does. Ask at the moment of use.
- **A dead button after "no".** The request returns at once, nothing happens, and it looks like a bug. Handle this case and test it.
- **Asking for more than you use.** Each permission is also open to every library in your app, and to an attacker who gets in. Remove what you don't need.
- **Forgetting the libraries.** An added package can bring permissions along. Look at the finished app, not only at your own file.
ai: It asks for everything at the start, because that keeps the code in one place.
do: Say "no" to your own app in every way. Use an Android emulator and a debug build, and put your app's name in place of `com.example.wallet`.
1. See what the installed app may really ask for. Is there a line you can't explain?
``` In a terminal
adb shell dumpsys package com.example.wallet \
  | grep permission
```
2. Tap "Scan" and deny. Do it again. The third time, no dialog appears. What does your app show?
3. Forget the answers, so you can start again:
``` In a terminal
adb shell pm clear-permission-flags \
  com.example.wallet android.permission.CAMERA \
  user-set user-fixed
```
4. Now allow it, go back to the home screen and take it away:
``` In a terminal
adb shell pm revoke com.example.wallet \
  android.permission.CAMERA
```
The system ends your app. Open it again: it must ask anew and not crash.
5. Make a list with three columns: permission, when you ask, what happens after "no". An empty third column is your next task.
q: Someone said no to the camera and now taps "scan" again. What do you show?
a: Say in one sentence that scanning needs the camera, and offer two buttons: one opens the settings, the other lets them type the number. The system's dialog may not appear any more, so a new request could do nothing, and the button would look broken. And the second way matters, because the person came to pay, not to discuss permissions.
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
part: Every check passes, and the money is gone
A stolen password is one kind of attack. Here's another: the right person, on their own phone, with their own finger, sends money to a thief. The server sees a perfect request.
This is called **social engineering**: the attacker works on the person, not on the code. The tools are always similar. **Fear**: "your account is being emptied". **Authority**: "I'm calling from the bank". **Hurry**: "you have two minutes". A frightened person doesn't read dialogs.
part: When the screen lies
Some attacks use another app on the same phone.
- **Overlays.** On Android, an app with a special permission can draw over other apps. It can put a fake login on top of yours, or a harmless picture above your "Confirm" button. The second trick is called **tapjacking**: the person taps the picture, and the tap lands on your button.
- **Accessibility services.** They read the screen aloud or press buttons for people who need that. A hostile app that gets this right can read and press too.
- **Screen sharing.** A "helper" asks the person to install a tool, and then sees every balance and code.
On iOS, ordinary apps can't draw over others. Screen sharing and phone calls work there as well.
part: What the system can do for you
On Android, a view can refuse touches while another window covers it (`filterTouchesWhenObscured`). From Android 12 on, the system blocks many such touches itself, and your app can ask it to hide those windows. Declare the permission `HIDE_OVERLAY_WINDOWS` and add one line to the activity:
``` Kotlin
window.setHideOverlayWindows(true)
```
The flag `FLAG_SECURE` keeps a window out of screenshots and most screen sharing. Don't block every accessibility service. Many people can't use their phone without one.
film: The tap that went through
F chip 4,12 26x18 person's finger
O box 36,4 60x24 Top layer
~g text 40,16 52x11 You won a prize
A box 36,42 60x24 Your app
b chip 48,54 36x11 Confirm
K icon:shield 36,72 60x26 System
> A hot; b hot :: The screen is a stack of layers. Your app shows the button "Confirm" for a payment.
> A plain; b plain; O bad "Hostile app"; g show :: A hostile app draws a picture above it. The person sees only a prize to tap.
> F 4,50 hot; b bad "Confirmed" :: The finger taps the prize. On an unprotected screen, the picture can let the touch pass, and it lands on your button.
> F 4,12 plain; b plain "Confirm"; K hot "Hide overlays" :: Now your payment screen asks the system to hide windows of other apps.
> O dim "Top layer: empty"; g hide; b good; K good :: The picture is gone. The person sees what they really confirm.
part: The secret that can't be read out
A code in a text message has a weakness that no design fixes: a person can read it to somebody else. And if a thief convinces the phone company to move the number to a new SIM card, called **SIM swap**, the codes go straight to the thief.
A **passkey** is a key pair. The private half stays with the person's devices or their password manager, and it answers only to the real site or app. There's nothing to read out, and a fake site gets no answer. That stops stolen logins. It doesn't stop someone who logs in correctly and then pays the thief.
part: Slow down the dangerous moment
For that case, only one thing is left: break the hurry. Collect small signals. A new recipient, an unusually high amount and a phone call in progress are each harmless. Together they aren't.
Send the signals to the server and let it decide, so you can change the rule today. A changed app could lie about them, so use them as hints and not as proof. For most payments, do nothing. For a few, ask one clear question or wait.
part: A worked example
A caller tells Mina that her account is in danger and that she must move 5,000 to a "safe account".
1. The app sees a new recipient, an amount ten times her usual one, and a call in progress.
2. The server answers "warn and hold for 30 minutes". These limits are examples.
3. The app shows: "Is someone on the phone telling you to do this? A bank never asks you to move money to keep it safe."
4. The buttons are "Stop the payment" and "Continue, it arrives in 30 minutes".
Mina hangs up. Otherwise she'd still have half an hour to cancel.
part: Common mistakes
- **The same warning on every payment.** People learn to tap it away. Show it rarely.
- **"Beware of fraud" as the text.** Describe this trick in the words the caller uses.
- **Blaming the person.** Then they don't report it. Make reporting easy.
- **Counting only the fraud you stopped.** Also count the honest payments you delayed.
ai: It suggests more checks for everyone. Fraud is a moving target, and every check also stops honest people. You need numbers for both.
do: Give your own app one signal, on an Android emulator. No real call is needed.
1. In your activity, read whether a call is active. This needs no permission:
``` Kotlin
val audio = getSystemService(AudioManager::class.java)
val inCall = audio.mode == AudioManager.MODE_IN_CALL ||
    audio.mode == AudioManager.MODE_IN_COMMUNICATION
```
The second value means calls made through apps.
2. Let the emulator ring, and answer on its screen:
``` In a terminal
adb emu gsm call 5551234
```
3. Open your payment screen. `inCall` should be true. End the call with `adb emu gsm cancel 5551234`, and it's false again.
4. Write the warning for "call, new recipient, high amount" in two sentences. Ask somebody what they'd do.
5. Add `setHideOverlayWindows(true)` to the payment screen only.
q: Someone is on a phone call while sending a large amount to a new recipient. What could the app do?
a: A call, a new recipient and a large amount are three signals that fit one well-known trick. Show a short warning that describes this trick, and hold the payment for a while or ask for a second step. The person still decides, but without the hurry, which is the attacker's main tool.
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
part: Data is also a debt
It feels safe to collect a little more, "in case we need it". But everything you store has to be protected, explained, found again and deleted. If your server is broken into, the thief gets exactly what you kept.
**Personal data** is more than a name. It's anything that can be tied to one person: a phone number, a location, a device's id, a list of what they tapped at night. Taking the name away often isn't enough. The places where a phone sleeps and works can point to one person.
So the strongest protection comes before all encryption: **don't have it**.
part: Four questions for each field
- **What for?** Name the decision that it helps you make. If there isn't one, leave it out.
- **How exactly?** Often a count, a city or an age group will do.
- **How long?** Give it an end date when you create it, and let a job delete it.
- **Who sees it?** Your team, support, a company behind a library?
It also matters where the work happens. If the phone itself can sort the photos or total the month's spending, the data never has to leave it.
part: What the stores want to know
Both stores show people what an app collects. Apple calls it the privacy label, Google the data safety form. You fill them in, and you answer for what the **libraries** in your app do too.
On iOS, there's also the **privacy manifest**, a file in which an app or a library lists the data it collects and why it uses certain system functions. And an app that wants to follow people across other companies' apps and websites has to ask them first.
On Android, many advertising libraries use an **advertising ID**, a number that lets companies recognise the same phone in different apps. A library can bring the permission for it into your app without a word.
part: Deleting is harder than saving
One tap in your app creates many copies. The database has one, and so do the analytics service, the support tool, the logs and last night's backup. If you delete only the row in the database, the person is still everywhere else.
So keep a list of all places, and send each deletion to all of them. Backups usually can't be changed one by one. There, the data disappears when the backup expires, and if you restore one, you run the deletions again.
Some records must be kept by law, such as payments. Keep those apart, for only that long, and say so.
film: One person, five copies
A box 2,4 34x92 Your app
u icon:user 9,20 20x34 Mina
j chip 6,66 26x18 delete me
B box 42,4 56x92 Where her data went
~a chip 46,18 22x18 database
~b chip 72,18 22x18 support tool
~c chip 46,42 22x18 usage data
~d chip 72,42 22x18 backup
~e chip 46,68 48x18 payment records
> u hot; j dim :: Mina uses your app for a year.
> u plain; a show; b show; c show; d show; e show :: Each action left copies in five places. Some belong to other companies.
> j hot; a hide :: She deletes her account. A simple version removes only the row in your database.
> b bad; c bad; d bad :: Three copies are still there. Nobody remembers them until a leak or a letter from a lawyer.
> b hide; c hide; d dim "ends in 30 days" :: A deletion list reaches every place. The backup ends by itself after its normal time.
> e hot "kept by law, apart"; j good "answered" :: Payment records stay as long as the law demands, apart from the rest. The app tells her so.
part: A worked example
A wallet wants to know why people give up during registration. The first plan is to record every tap with the phone number.
1. **What for?** To find the step where people stop.
2. **How exactly?** One count per step is enough: "step 3 reached".
3. **How long?** 90 days, as an example. Then only the totals stay.
4. **Who sees it?** The app team. No outside service is needed.
The result: 1,000 people reached step 2 and 600 reached step 3. The answer is as good as in the first plan, and a thief would find nothing about anyone.
part: Common mistakes
- **Personal data in logs.** A whole request is written to the log "for debugging", with name and number. See [[mleak|where apps leak]]. Log an id for the request, not its content.
- **Filling in the store form from memory.** Then it doesn't match what the libraries send. Look at the real traffic first.
- **Calling data anonymous when it has an id.** If the same number returns each day, it's still one person.
- **Making deletion hard to find.** Both stores want account deletion to start inside the app if accounts can be created there.
ai: It logs "everything, just in case". Each field is a future question from a lawyer.
do: Find out what your own app collects, without asking anyone.
1. List the permissions of the finished Android app. The tool comes with the Android SDK, in `cmdline-tools/latest/bin`:
``` In a terminal
flutter build apk --release
apkanalyzer manifest permissions \
  build/app/outputs/flutter-apk/app-release.apk
```
If you see `AD_ID` and you show no ads, a library brought it.
2. On a Mac, build for iOS and list the privacy manifests:
``` In a terminal
flutter build ios --release --no-codesign
find build/ios -name "PrivacyInfo.xcprivacy"
```
Open one. `NSPrivacyCollectedDataTypes` names what this library says it collects.
3. Record your own app's traffic for ten minutes, with the setup from [[mlab|the lab]]. Write down every host that isn't yours.
4. Compare the list with your store form. Then take one field that nobody uses and remove it.
q: Someone deletes their account. What has to happen?
a: The personal data goes from every place that has a copy: database, search, analytics, support tools and logs. Backups follow when they expire. If you miss one, the person is still in it. What the law makes you keep, such as payment records, you store apart and only as long as required. Tell the person what was deleted and what stays, and why.
got: You can answer "what do you know about me?" for your app, completely.
ref: Google Play: account deletion | https://support.google.com/googleplay/android-developer/answer/13327111?hl=en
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
part: A guest with all the keys
A **library**, also called a package or SDK, is code that someone else wrote and you build into your app. The sandbox puts a wall around your app, not inside it. So the library runs in your process, as you. It can read your files, use every permission that people gave to you, and send data over your network.
That needs no bad intent. A crash report may include a screen with a balance.
part: You didn't choose most of them
You add ten packages. Each needs others, and those need more. The ones you never named are called **transitive** dependencies. They're in your app just the same.
This is the **supply chain**: everything and everyone between an author's keyboard and your user's phone. An attacker who can't get into your app can try to get into something it uses:
- They take over the account of an author and publish a new version.
- They offer to help with an abandoned package.
- They register a name that looks like a known one, or one that AI assistants often invent.
The defence starts with a **lockfile**, such as `pubspec.lock`. It records the exact version of every package, and for packages from pub.dev a checksum too. So each build gets the same code, and an update is something you do on purpose, and read.
part: Five questions before you add one
1. **Who maintains it?** Look at the publisher, the last releases and the open problems.
2. **What does it send, and where?** You must declare that in the stores.
3. **What does it bring along?** Permissions, size, more packages.
4. **What does it do at start?** On Android, a library can start itself before your own code runs.
5. **How do we get rid of it?** If the answer is "we can't", think again.
For something small, 50 lines of your own may be cheaper. For encryption, never write your own. Take a well-known library.
part: Keep it on a leash
Put one small class of your own around the library, a **wrapper**. The rest of the app knows only the wrapper. Then there's one place to replace it, to filter what it gets, and to switch it off.
The switch is a flag on your server. But there's a trap: if the library crashes at the start, the app dies before it can ask the server. So the wrapper needs two things that work without a network: the last saved answer, and a mark on disk that says "I'm starting the library now". If the mark is still there at the next start, the last try failed.
film: The switch that came too late
A box 2,4 56x92 Your app
w chip 6,18 24x18 wrapper
l chip 32,18 22x18 library
m chip 6,46 48x12 no mark on disk
t text 6,72 48x11 starting
S box 64,4 34x92 Your server
f chip 68,40 26x18 library: on
> l hot :: The app starts, and the library with it. All is well.
> l bad "crash"; A bad :: Its maker changes something on their server. Now the library crashes at each start, and your app with it.
> f hot "library: off" :: You switch it off. But the app dies before it can read the new answer. The switch comes too late.
> A plain; l dim "library"; w hot; m hot "mark: starting" :: With a wrapper, the app writes a mark before it starts the library. After the crash, the mark is still there.
> w good "skip it"; m plain; t good "app is running" :: At the next start, the wrapper sees the mark and leaves the library out. The app lives.
> f 32,42 22x18 good "off"; m 6,62 48x10 plain "off, saved" :: Now it has time to ask the server. It gets "off" and saves it. No release was needed.
part: A worked example
An ads library crashes for 3% of users after its server sent something new. With 200,000 people a day, that's 6,000.
- **Without a switch:** you remove it, build, test and wait for the store's review. Then people must update, and some never do.
- **With a switch:** you see the crash reports, set the flag to "off", and the crashes stop as phones start again. The only thing missing is the ads.
part: Common mistakes
- **Taking a name from an AI answer.** Search for it on pub.dev first, and check the publisher and the source code.
- **Updating everything at once.** If something breaks, you don't know which one. Update in small groups and read the changes.
- **Never updating.** Then known holes stay open.
- **Calling the library from thirty places.** You can't switch it off or replace it. Use one wrapper.
- **Forgetting the switch for the library's own start.** A wrapper can't stop what runs before it. Turn off the automatic start in the library's settings, if it has one.
ai: It suggests a package by name from memory. It may be abandoned, or not exist at all, and attackers register such invented names.
do: Take stock of your own app. Run this in its folder.
1. See the whole tree, without the tools that you use only for development:
``` In a terminal
dart pub deps --no-dev --style=compact
```
Compare the number of direct and transitive packages.
2. See which are behind, and which are no longer maintained:
``` In a terminal
dart pub outdated
```
A package that its author gave up is marked as discontinued. Look for a replacement for these first. If nothing is behind, this list stays empty, but `dart pub get` still tells you how many are discontinued.
3. Let your build server refuse surprises. This fails if the lockfile doesn't match:
``` In a terminal
dart pub get --enforce-lockfile
```
4. Choose the library with the most calls and find them with `grep -rn "package:its_name" lib`. If more than one file appears, write the wrapper.
5. On an emulator, let the wrapper throw an error in place of the library. Does your app still start?
q: An ads library crashes for 3% of your users after its server sent something new. You changed nothing. What helps now?
a: A switch on your server that keeps the library from starting, with a saved answer on the phone and a mark that notices a failed start. Then the crashes stop without a release. Without it, you wait for a build, a review and an update on each phone, although you changed nothing. The library runs in your process, so its crash is yours.
got: You can name every library that starts with your app, and switch off the ones you could live without.
ref: Dart: pub deps | https://dart.dev/tools/pub/cmd/pub-deps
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
