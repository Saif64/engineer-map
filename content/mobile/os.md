== mproc | 1 | One app, one process, one sandbox
what: The system starts each app in its own **process**, with its own memory. It also gives the app its own identity and a private folder that other apps can't open. That box is the **sandbox**.
Everything outside the box goes through the system: the camera, the network, other apps, the keyboard. The system checks each request and can say no.
A process isn't your app. It's a room the system lends you, and it can take the room back at any time.
know: You've used a permission dialog and a private app folder. Both are the sandbox at work. This lesson shows what stands behind them.
part: Why phones need walls
Your phone runs code from dozens of companies, right next to your bank and your photos. On a classic desktop computer, every program you start runs as **you**. A free game can read the same files as your mail program, because to the system both are simply "you".
Phones were designed the other way round. The system trusts **no app**, including yours. Each one is locked in a box, and it gets out only by asking.
There are two walls around that box. The first one separates **memory**. The second one separates **everything else**: files, camera, network, other apps.
part: The first wall: a process has its own memory
When someone taps your icon, the system creates a **process**. That's a running program together with the memory it uses. Inside it are your code, your libraries, your objects and at least one **thread**, a worker that runs the code line by line. The first one is the **main thread**. It draws the screen and handles touches. On Android, all parts of your app share this one process and this one thread unless you ask for something else.
"Its own memory" is meant literally. A process never sees the real memory chips. It sees a private list of addresses, and the processor translates each address to a real place. Address 5000 in your app and address 5000 in a game are two different places.
So your app can't even **name** the game's memory. There's no address it could write down. That's stronger than a rule that says "don't look".
It has a second benefit: when the game crashes, only the game's process ends. Yours doesn't notice.
film: Same address, different memory
A box 2,4 40x44 Your app
B box 2,52 40x44 A game
a chip 8,24 28x18 address 5000
b chip 8,72 28x18 address 5000
M box 58,4 40x92 Memory chips
~x fill 64,22 28x18 your balance
~y fill 64,66 28x18 game score
> a hot :: Your app reads its address 5000.
> a plain; x show good :: The processor translates it to a real place in the memory chips. Your balance is stored there.
> b hot :: Now the game reads address 5000 too. The same number.
> b plain; y show hot :: It gets a different place, with the game's own data. Each process has its own translation table.
> b bad "read the balance?" :: Could the game read your balance? It would need an address that leads there, and its table has none.
> b hide; B bad "Game crashed"; y hide :: The game crashes. Its process ends and its memory is freed. Your app keeps running.
quiz: Your app and a game both use address 5000. What happens?
- They overwrite each other's data. :: Each process has its own table, so the same number leads to two different places.
* Nothing. They are two different places. :: The processor translates each app's addresses separately. The number only means something inside one process.
- The system stops the second app. :: There's nothing to stop. Both are allowed to use that number.
part: The second wall: identity
Memory isn't the only thing worth protecting. Files live on a disk that all apps share. So the system needs to know **who** is asking.
- **Android** gives every app its own user number when it's installed, for example `10234`. Your private folder belongs to that number, and nobody else may open it. A second set of rules, called SELinux, still holds if the file permissions are set wrongly.
- **iOS** runs all apps you install as the same user, called `mobile`. There, the wall is a sandbox profile that the kernel checks for each app. Your folder gets a random name at installation. Extra rights, such as iCloud, are written into the signed app as **entitlements**.
The **kernel** is the core of the operating system, and the only part that talks to the hardware directly. It does the checking on both systems. That's why the programming language doesn't matter: Dart, Kotlin, Swift and C all have to use the same door.
part: What's inside the box with you
Here's the part that people miss. The wall is around the **app**, not around each piece of code in it. An advertising library that you add runs in your process, with your user number. It can read your memory and your files, and it can use every permission that the user gave to you.
So "is this library trustworthy?" is really the question "would I give this company my app's keys?" There's more on that in [[msdk|other people's code in your app]].
film: Who can reach the login token?
W box 2,4 56x92 Your app's sandbox
t chip 8,24 24x18 login token
c chip 8,72 24x18 your code
s chip 34,72 22x18 ad library
G box 66,4 32x40 Another app
g chip 70,22 24x18 its code
K icon:shield 70,58 24x36 Kernel
> c hot; t hot :: Your own code reads the token. It lives in your sandbox, so nobody asks questions.
> c plain; t plain; g hot :: Another app tries to open the same file.
> g bad "refused"; K hot :: The kernel compares identities. The file belongs to your app's number, so the answer is no.
> g plain "its code"; K plain; s 34,48 hot :: Now the advertising library in your own app asks.
> s bad; t bad :: Nothing stops it. It runs in your process, with your identity. To the kernel, it's you.
quiz: You add an advertising library to your app. Whose files can it read?
- Only its own. :: The wall is around the app, not around each library inside it.
- Every app's on the phone. :: It's locked in your sandbox like the rest of your code.
* Everything your app can read. :: It runs in your process with your identity, so the kernel sees no difference.
part: Getting something from outside
Say you want to scan a QR code. Your process can't touch the camera. This happens instead:
1. Your app sends a message to a system process that owns the camera.
2. The kernel delivers it and attaches your app's identity. Your app can't fake that part.
3. The system looks up what the user allowed. The first time, your app has to ask, and the user sees a dialog.
4. If the answer is yes, the system operates the camera and hands the pictures to your app.
Every "native feature" you've ever used works like this. You never hold the camera. You hold a promise from the system, and it can be taken back while your app is running. That's why each such call needs an answer to "what if it says no?".
part: The room is only borrowed
A phone has little memory and many apps. When it runs short, the system ends processes, starting with the least important: apps in the background that aren't doing anything. An app in front of the user is the last to go.
Your code isn't asked first. Whatever was only in memory is gone, and whatever was on disk is still there. When the user comes back, they expect to find everything as they left it. How to do that is the subject of [[mdeath|process death and saved state]].
part: A worked example
A wallet app keeps three things: the login token in a variable, the list of payments in a database file, and a receipt that the user saved to the shared photo library. Who can reach what?
- **Another app** reaches neither the token nor the database. With photo permission, it can see the receipt, because you moved that outside the box.
- **A library in your app** reaches all three.
- **After the system ends your process**, the token is gone unless you also stored it. The payments and the receipt are still there.
- **Someone who has full control of their own phone** (a "rooted" or "jailbroken" one) reaches everything, because they control the kernel that does the checking.
The last line is the reason for the whole security stage of this map: the sandbox protects your user from other **apps**. It doesn't protect your business from the phone's **owner**.
part: Common mistakes
- **"Both apps are mine, so they can share files."** The system sees two apps, so there are two boxes. Share on purpose: a content provider on Android, an app group on iOS.
- **Keeping the only copy in memory.** It works all day on your desk and fails for people with a full phone. If losing it would hurt, write it to disk.
- **Saving a full file path.** On iOS the name of your folder is random, and it can change with a new installation. Save the path relative to your folder and build the full one each time.
- **Treating the sandbox as a safe.** Don't store something in the app that would hurt you if the phone's owner read it, such as a password for your server.
ai: It writes to a path or reads another app's data as if the phone were a laptop. It works on an emulator with old settings and fails on a real phone. Ask it: "Which process does this run in, and which identity does it have?"
do: See both walls with your own eyes. You need an Android emulator and any app of yours, installed as a debug build. Replace `com.example.wallet` with its name.
1. Start your app, then list the running processes and look for it:
``` In a terminal
adb shell ps -A | grep com.example
```
You'll see something like this. The first column is the app's user, and the second is the process number.
``` Example output, shortened
u0_a234   8123   com.example.wallet
u0_a235   8240   com.example.game
```
2. Try to look into the private folder from outside. You'll get "Permission denied", because the terminal has another identity:
``` In a terminal
adb shell ls /data/data/com.example.wallet
```
3. Now do it with your app's identity. This works only for debug builds:
``` In a terminal
adb shell run-as com.example.wallet ls
```
4. End the process, open the app again and repeat step 1:
``` In a terminal
adb shell am force-stop com.example.wallet
```
The user (`u0_a234`) is the same, and the process number is new. The identity belongs to the **installed app**. The process belongs to **this one run**.
q: Two of your own apps are installed on one phone. Can one read the other's database file directly? And can an analytics library inside the first app read it?
a: The second app can't. It has its own sandbox, even with the same developer. The two have to share on purpose, for example through a content provider on Android or an app group on iOS.
The library can. It runs inside the first app's process, with that app's identity, so to the kernel it is the first app.
got: You can draw what's inside your process, what's outside it, and who stands at the door. And you can say why a library is inside.
ref: Android: the application sandbox | https://source.android.com/docs/security/app-sandbox
ref: Android: processes and threads | https://developer.android.com/guide/components/processes-and-threads
ref: Apple: security of the running process | https://support.apple.com/guide/security/security-of-runtime-process-sec15bfe098e/web
arch: A Your_app smartphone 0,0; B Other_app smartphone 2,0; F Private_folder hard-drive 0,1; K System shield 1,1; C Camera eye 1,2; N Network wifi 2,2
A>F save a file :: Your folder. Nobody asks questions.
B!F read that file :: Another app has another identity. The kernel refuses.
A>K may I use the camera? :: Outside the sandbox, everything is a request.
K>K check the permission :: The system looks up what the user allowed. It may show a dialog.
K>C open it for the app :: The system uses the camera on your behalf and hands you frames.
B>K send this to Your app :: Apps talk to each other through the system too, never directly.
K>A here's a message :: It comes from outside your box, so treat it like input from a stranger.

== mlife | 1 | The app lifecycle
what: Your app doesn't decide when it runs. The system moves it between states, and tells you on the way.
- **Foreground:** visible and receiving touches.
- **Inactive or paused:** visible, but something is in front of it, such as a call.
- **Background:** not visible. You have a few seconds to finish.
- **Suspended or cached:** still in memory, but no code runs.
- **Gone:** the system took the memory back, usually without telling you.
Save what matters when you leave the foreground. There may be no later moment.
know: You've seen `AppLifecycleState` or `onStop`. The names differ between toolkits. The states underneath belong to the system.
part: Why the system decides, and you don't
A program on a desktop computer runs until you close it. It may sit in a hidden window all day and keep working. The computer has a cable and plenty of memory.
A phone has one small battery, and people jump between twenty apps without ever closing one. If all twenty kept running, the battery would be empty by noon.
So phones follow another rule: **only what the user can see gets to run freely**. Everything else is slowed down, stopped or removed.
Your app is told about most of these moves through a **callback**, a function of yours that the system calls. The path an app takes from start to end, with its callbacks, is its **lifecycle**.
part: The way down
Think of a staircase. The app starts at the top and moves down one step at a time.
The top step is the **foreground**. Your code runs, and the system protects your process.
One step down, something covers your app or takes the touches away: a system dialog, a call, the app switcher. Your app is still partly visible. Android calls this paused, iOS calls it inactive. It may last one second or ten minutes, and you can't know which. Pause the video, and keep the screen as it is.
On the next step the app isn't visible any more. This is the **background**, and it's short. On iOS, your background method has five seconds to return, and shortly after that the system stops your code. Android lets you finish the callback too, and then your process becomes **cached**: kept in memory only because the user might return.
Then comes the step that surprises people. The app is still in memory, but **no code runs**. iOS calls it suspended. Android 14 and later freeze a cached app about ten seconds after it was cached, so all its threads stand still. When the whole app is frozen, Android also closes its open network connections.
Below that is nothing. When memory is needed, the process is removed.
film: Down the stairs
A box 2,4 46x28 On screen
B box 2,36 46x28 Background
S box 2,68 46x28 Suspended
a fill 8,17 32x12 your app
C icon:cpu 58,4 38x36 code runs
D box 56,42 42x26 Disk
~d fill 60,55 34x11 draft saved
~T fill 56,76 42x12 seconds left
> a hot; C good :: Your app is on screen. Its code runs, and its process is one of the last the system would touch.
> a 8,49; T show hot :: The user goes to the home screen. Your app is in the background, and a short countdown begins.
> d show good; T 20x12 "" :: This is the moment to save. The draft goes to the disk while your code still runs.
> a 8,81 dim; C bad "code stopped"; T hide :: Time is up. The app stays in memory, but it's frozen in the middle of whatever it was doing.
> a plain hide; S bad "Removed" :: Another app needs memory. Yours is removed, and no code of yours runs, so nothing can tell you.
> d hot :: What you saved on the way down is still on the disk. Everything else is gone.
quiz: The user is typing a note. When do you save it?
* While your code still runs: on a change, or when the app leaves the foreground. :: That's the last moment you can be sure of. Later ones may never come.
- When the app is closed. :: A suspended app can't run code, so usually nothing tells you about the end.
- When the user opens the app again. :: By then the process may be gone, and the note with it.
part: Same steps, different names
Each toolkit has its own words for these steps. Flutter, for example, gives you one list for all systems:
- `resumed`: visible, and it has the user's attention.
- `inactive`: partly visible, or without attention. On Android this includes `onPause`.
- `hidden`: a step that Flutter adds, so that every system passes through the same list.
- `paused`: not visible. On Android this is `onStop`, and on iOS it's the background.
- `detached`: the engine runs without a screen, for example before the first screen exists.
Look at the trap: Android's "pause" is Flutter's `inactive`, and Flutter's `paused` is Android's "stop". Always check which word a guide means.
part: There's no goodbye
You might expect a last callback, "the app is closing", with time to clean up. Both systems have something that looks like it, and you can't rely on either.
On Android it's `onDestroy`. The documentation says it isn't guaranteed to be called when the system ends a process. On iOS it's `applicationWillTerminate`. For most apps it generally isn't called, because the app is moved to the background and suspended first. A suspended app can't run code, so it can't be told anything.
That leaves two good moments to save:
1. **When something changes.** Real data, such as a new contact, goes to the disk right away.
2. **On the way down.** Drafts and positions are saved when the app leaves the foreground: `sceneWillResignActive` or `sceneDidEnterBackground` on iOS, `onStop` on Android. Android's guide advises against saving in `onPause`, because that moment is too short.
One more job belongs here. When your app goes to the background, iOS takes a picture of the screen and shows it in the app switcher. Hide anything secret before that.
quiz: Your app is suspended, and the system needs its memory. What does your app notice?
- It gets a last callback to save. :: Suspended means that no code runs, not even a callback.
* Nothing at all. :: The memory is simply taken back. That's why you saved on the way down.
- It gets a few extra seconds. :: Those came earlier, right after it left the screen.
part: The way back up
Coming back from suspended is fast, because everything is still in memory. That's also the danger. Your app wakes up and believes that no time has passed.
But the phone may have been in a pocket for a day. The balance on the screen is old, the connection is dead, the login may have expired, and the user may have withdrawn a permission. So treat "back in the foreground" as an event of its own: check the clock, load fresh data, and look at your permissions again.
part: A worked example
A wallet app sends a login code that's valid for 60 seconds. The screen shows a countdown. The first version subtracts one on every tick of a timer:
``` Dart, the wrong way
var left = 60;
Timer.periodic(const Duration(seconds: 1), (_) {
  setState(() => left--);
});
```
On your desk it works. A real user leaves the app to read the code in another one, and the ticks stop. A timer in a frozen process isn't late. It isn't running.
The second version stores a point in time, and works out the rest whenever it draws:
``` Dart, the right way
final end = DateTime.now().add(
  const Duration(seconds: 60),
);
int left() =>
    end.difference(DateTime.now()).inSeconds;
```
The timer now only asks for a redraw. It may stop for an hour, and the next number on the screen is right again. If the result is below zero, offer a new code. The final decision still belongs to the server, because a user can change the phone's clock.
The rule behind it: **store when something ends, never how much is left**.
film: A countdown that lies
R box 2,4 96x26 On the server: the code is valid
r fill 6,17 88x11 60 s left
A box 2,34 96x26 In your app: the counter
c fill 6,47 88x11 60 s left
p icon:smartphone 6,64 34x34 app open
k chip 52,70 44x22 code 4821
> r good; c good; k hot :: The server sends a code that's valid for 60 seconds. The app starts counting down.
> r 59x11 "40 s left"; c 59x11 "40 s left" :: Twenty seconds later both agree.
> p bad "app frozen"; r 30x11 "20 s left" :: The user switches to another app. Yours is frozen, so its counter stands still. The server's clock doesn't.
> r 3x11 bad ""; R "On the server: expired" :: The code expires. Nothing in your app knows it.
> p hot "app open"; c hot :: The user comes back. The screen still promises 40 seconds.
> k bad "refused" :: They type the code and get an error. To them, your app is broken.
> c 3x11 bad ""; A "In your app: 10:01:00 has passed"; k good "get a new code" :: The fix: remember when the code ends. On return, compare that with the clock and offer a new code.
part: Common mistakes
- **Saving in the closing callback.** It works when you test with the back button, and it's never called when the system removes the app. Save on change and on the way down.
- **Starting long work on the way down.** An upload that begins in the background callback is cut off halfway. Start it earlier, or hand it to the system as described in [[mbg|background work]].
- **Treating "inactive" as "gone".** If you clear the form when a system dialog appears, the user loses it by looking at a notification. Pause things there, and don't reset them.
- **Trusting old data after a return.** You notice it in reports such as "it shows yesterday's balance". Refresh on return, and show how old the number is until the new one arrives.
ai: It saves data in the "app is closing" callback. That callback often never comes: a suspended app is simply removed. Ask it: "Which line runs if the system removes the app while it's suspended?" The right answer is "none".
do: Watch the staircase in your own log. You need a Flutter app and an Android emulator.
1. Put this into the state class of your first screen, and import `dart:async`:
``` Dart
late final AppLifecycleListener life;
@override
void initState() {
  super.initState();
  life = AppLifecycleListener(
    onStateChange: (s) => debugPrint(s.name),
  );
  Timer.periodic(const Duration(seconds: 1),
      (t) => debugPrint('tick ${t.tick}'));
}
```
2. Start it with `flutter run`. Pull down the notifications and close them again. You'll see `inactive`, then `resumed`.
3. Press the home button. You'll see `inactive`, `hidden`, `paused`, and the ticks go on for now. Open two other apps, such as Settings and Clock. On Android 14 and later the ticks stop about ten seconds after that: the process is frozen.
4. Wait half a minute and come back. You'll see `hidden`, `inactive`, `resumed`. The tick number jumps, for example from 25 to 59, because missed ticks are never delivered.
5. Go home once more, wait two seconds, and remove the process the way the system would. Use your own app's name:
``` In a terminal
adb shell am kill com.example.wallet
```
The log just ends. There's no line for this event, and that's the result you should remember. Remove the test code afterwards.
q: Why is "save when the app closes" a bug?
a: Because there's no reliable closing event. Before the system removes an app, it usually suspends it, and a suspended app can't run any code, not even a callback. So the last moment that's certain is the way down, while your code still runs. Save when the user changes something or when you leave the foreground.
got: You can say for any moment whether your code is allowed to run, and what will happen to unsaved work.
ref: Android: processes and app lifecycle | https://developer.android.com/guide/components/activities/process-lifecycle?hl=en
ref: Android: how cached apps are frozen | https://source.android.com/docs/core/perf/cached-apps-freezer
ref: Apple: managing your app's life cycle | https://developer.apple.com/documentation/uikit/managing-your-app-s-life-cycle
ref: Flutter: the lifecycle states | https://api.flutter.dev/flutter/dart-ui/AppLifecycleState.html
arch: G Gone circle-x 0,0; F Foreground smartphone 1,0; I Inactive pause 2,0; B Background clock 1,1; S Suspended hourglass 1,2
G>F tap on the icon :: A cold start: new process, everything built from nothing.
F>I a call comes in :: Still visible, but touches go somewhere else. Pause the video here.
I>F the call ends :: Nothing was lost, because nothing was removed.
F>B home gesture :: Not visible any more. This is your moment to save. You have seconds, not minutes.
B>S time is up :: Your code stops in the middle of whatever it was doing. Timers don't fire.
S>F user comes back :: A fast return: memory is still there, and the screen looks untouched.
S!G system needs memory :: No warning and no callback. Unsaved work is gone.

== mdeath | 1 | Process death and saved state
what: Someone fills in a form, opens the camera to scan a card, and comes back to an empty screen. The system removed your process to free memory, then started a **new** one and opened the same screen.
There are three kinds of state, and each needs its own home:
- **Screen state** (scroll position, a typed draft): a small saved bundle that the system keeps for you.
- **App data** (payments, contacts): the database.
- **Things you can load again:** nothing to save.
know: Hot restart loses state, and you've learned to live with it. Process death is the same thing happening to a user, in the middle of a payment.
part: An app that looks open and isn't
Open the app switcher on a phone and you see twenty apps. Most people think these are twenty running apps. They're twenty **pictures**. Behind some of them there's a process waiting in memory. Behind the others there's nothing.
The phone can't keep twenty processes, so it removes the ones that nobody looks at, as you saw in [[mlife|the app lifecycle]]. It doesn't tell the user. It keeps the picture and remembers which screen was open. When the user taps the picture, it starts a new process and opens that screen again.
For the user, nothing happened. They looked at another app for a minute. For you, everything happened: a new process, empty variables, and a screen that's built from nothing.
That's **process death**. The user sees it only if you didn't prepare for it.
part: A small package that survives you
If everything in your process is gone, where can a half-typed amount survive? It has to be **outside** the process.
Both systems offer the same thing: when your app leaves the foreground, it may hand over a small package of data, the **saved state**. The system keeps it and gives it to the next process.
- **Android** keeps the package, called a bundle, in its own memory. It hands it back when it creates the screen again.
- **iOS** asks each window of your app for an activity object that describes where the user was. The older way writes an encrypted file. Either way, you have to switch it on.
The package belongs to the **screen**, not to the app. When the user closes the screen on purpose, the system throws it away. So it's a home for things that matter only while the screen is open.
film: The package outside the process
P box 2,4 44x58 Your process
f fill 6,18 36x12 amount: 500
m fill 6,34 36x12 list of 80
S box 56,4 42x58 The system
~b fill 60,18 34x12 amount: 500
K icon:hard-drive 56,65 42x33 database
u icon:user 2,65 44x33 user
> f hot; u hot "typing" :: Someone types an amount. It lives in a variable in your process, next to a loaded list of payments.
> f plain; b show good; u plain "opens the camera" :: They open the camera. While your app goes to the background, it hands over a small package: the amount.
> P bad "Process ended"; f hide; m hide :: The camera needs memory. Your process is removed, with every variable in it.
> u hot "comes back"; P plain "A new process" :: The user returns. The system starts a new process and opens the same screen. It's empty.
> f show good; b hot :: The system hands the package to the new screen, and the amount is back in its field.
> m show good; K hot; b plain :: The list was never in the package. It's loaded from the database again.
quiz: The system ended your process, and the user comes back. What do they expect?
- The start screen, like a fresh launch. :: That's right after a swipe. Here they never left, as far as they know.
- A message that the app was closed. :: They didn't close it. It would only confuse them.
* The same screen, the same scroll position and the half-typed draft. :: For them, nothing happened. Rebuilding that illusion is your job.
part: Three kinds of state, three homes
So you have to sort your state. Ask one question about each piece: **what would the user lose?**
1. **Their work on this screen.** A typed amount, the selected tab, how far they scrolled. It's small, and it belongs to the screen. Home: the saved state.
2. **Something they own.** A payment, a contact, a long message they've been writing for ten minutes. It has to survive even if they close the app or the battery dies. Home: a file or a database, as soon as it changes.
3. **Nothing.** A list that came from the server, a picture, a search result. You can get it again. Home: none, or a cache to make it faster.
There's a fourth place that looks like a home and isn't: an object in memory that lives longer than the screen. Android calls it a `ViewModel`. In Flutter it may be a store or a bloc.
It was made for another problem. When the user turns the phone, Android by default destroys the screen and builds it again in the **same** process. An object outside the screen survives that. But it's still inside the process, and it dies with it.
film: Turning isn't ending
P box 2,4 96x54 Your process
S box 6,18 42x36 Screen
f fill 10,34 34x12 field: 500
m fill 56,34 36x12 store: 500
B box 2,64 96x32 Kept by the system
p fill 28,79 44x12 package: 500
> f hot :: A typed amount is in three places: in the field, in a store in memory, and in the package.
> f hide; S bad "Destroyed" :: The user turns the phone. Android destroys the screen, but the process goes on.
> S plain "New screen"; f show good; m hot :: The store is still there and fills the new field. The test is green, and the developer is happy.
> f hide; S hide; m hide; P bad "Process ended" :: Now the system ends the process. The store was inside, so it goes together with the screen.
> P plain "New process"; S show; m show bad "store: empty" :: The new process has a new store, and it's empty.
> f show good; p hot :: Only the package was outside. That's why it can fill the field again.

quiz: Where does a payment belong?
- In the small saved bundle of the screen. :: That bundle is dropped when the user swipes the app away.
* In the database. :: It belongs to the user, not to the screen, so it must survive both a kill and a swipe.
- In a variable, because it loads fast. :: Whatever is only in memory disappears with the process.
part: Keep the package small
On Android, the package has to fit through a channel that carries at most 1 MB for all calls at once. Put a photo in there and the app crashes while the user is leaving.
The rule is: **save the key, not the thing**. Don't save the payment. Save its number, and load the payment from the database when the screen opens. A package with an id, a scroll position and a few texts is far below any limit.
Leave out secrets too, such as a PIN. Nobody expects a typed PIN to come back.
part: How you ask for it
On Android with Compose, `rememberSaveable` puts a value into the package, and `remember` doesn't. In a `ViewModel`, a `SavedStateHandle` does the same job.
In Flutter, nothing is restored until you give things a name. The name is how the new process finds the right value:
``` Dart
MaterialApp(
  restorationScopeId: 'app',
  home: const SendMoneyPage(),
);

TextField(
  restorationId: 'amount',
  keyboardType: TextInputType.number,
);
```
The first name switches restoring on for the app. The second one saves the text of this field. If you use your own controller for the text, the field leaves the job to you, and you need a `RestorableTextEditingController`. Screens that you opened come back only if you used the methods with "restorable" in the name, such as `restorablePush`. On iOS there's one more step: the Flutter view needs a restoration ID in Xcode.
part: A worked example
A user wants to send 500 to Mina. The page holds Mina's contact id, the amount and a note. They typed the amount and now tap "scan" to read a code with the camera app.
1. Your app leaves the screen. The package gets `contact: 71`, `amount: 500` and `note: ""`. That's less than 100 bytes.
2. The camera app needs a lot of memory. The system ends your process.
3. The user scans the code and returns. A new process starts and gets the package.
4. The page reads `contact: 71` and loads Mina's name and picture from the database. The amount is in its field again.
5. The balance isn't in the package. The page asks the server for it, because an old balance would be wrong.
What if they had already tapped "send"? Then it's a payment, and it belongs in the database **before** the request leaves the phone. The new process looks there and asks the server what became of it. It must never send again only because the screen was restored. That's the idea behind [[moff|the outbox]].
part: Common mistakes
- **Testing by turning the phone.** A turn keeps the process, so an object in memory passes the test. Only ending the process shows the truth.
- **Saving the whole object.** It works with three test items and crashes with three hundred. Look for `TransactionTooLargeException` in your crash reports, and save ids.
- **Restoring the screen without its past.** The detail page comes back, and the back button leads out of the app. Restore the path to the screen as well.
- **Restoring everything after a swipe.** When the user closes the app on purpose, a clean start is what they expect.
ai: It keeps the draft in a view model or a store in memory and calls it saved. That survives a rotation. It doesn't survive the end of the process. Ask it: "Is this value inside or outside the process while the camera is open?"
do: Kill your own app the way the system does. You need an Android emulator and a debug build. Replace `com.example.wallet` with your app's name.
1. Open a form in your app and fill in half of it. Note the process number:
``` In a terminal
adb shell pidof com.example.wallet
```
2. Press the home button and wait two seconds. This matters, because the next command only ends apps in the background:
``` In a terminal
adb shell am kill com.example.wallet
```
3. Run `pidof` again. It prints nothing. Now open the app switcher: your app is still there, as a picture.
4. Tap it, and run `pidof` once more. The number is new, so this is a new process.
5. Look at every field, the scroll position and the back button. Whatever is empty needs a home. Choose one of the three and repeat the test.
Don't use `am force-stop` for this. It counts as closing the app on purpose, and the package is thrown away.
On iOS, run a release or profile build, go to the home screen, press Stop in Xcode, and open the app from its icon.
q: Which state should come back after the system killed the app, and which shouldn't come back after the user swiped it away?
a: After a system kill, the user never left as far as they know, so everything should return: screen, scroll, draft. After a swipe they closed the app on purpose, so a fresh start is what they expect, and the system drops the saved state too. Real data, such as a payment or a contact, stays in both cases. It belongs to the user and not to the screen, which is why it lives in the database.
got: You test process death on every form you build, and you can name the home of each piece of state.
ref: Android: saving UI state | https://developer.android.com/topic/libraries/architecture/saving-states?hl=en
ref: Flutter: restoring state on Android | https://docs.flutter.dev/platform-integration/android/restore-state-android
ref: Apple: preserving your app's UI across launches | https://developer.apple.com/documentation/uikit/preserving-your-app-s-ui-across-launches
sim: death

== mmem | 1 | Memory, leaks and the killer
what: Phones have little memory and no patience. When memory runs short, the system ends background apps first. If the app on screen asks for too much, it ends that too, and the user calls it a crash.
Unused objects are cleaned up for you, but only when **nothing points to them**. A **leak** is something forgotten that still holds on: a listener, a timer, a callback in a long-lived object. It keeps a whole screen and its pictures alive.
Android runs a **garbage collector** that searches for unreachable objects. Swift counts **references**, so two objects that hold each other never reach zero.
know: `dispose()` exists for this. A stream subscription you forget to cancel keeps its screen in memory for as long as the stream lives.
part: Why memory runs out
A laptop that runs short of memory moves old data to its disk and gets slower. Phones mostly don't do that. They compress some memory, and when that isn't enough, they end whole processes.
Two different limits can hit you:
- **The phone is full.** The system frees memory by ending apps, and it starts with the ones nobody is looking at. A small app in the background has a better chance to stay.
- **Your app is too big.** Even with free memory left, one app may only use so much. On Android, objects made by Kotlin and Java live in a **heap**, a memory area with a fixed maximum that depends on the phone. Go over it and you get an `OutOfMemoryError`. On iOS, the system ends the process at its limit, and your code gets no error to catch.
Both systems may warn you first: `onTrimMemory` on Android, a memory warning on iOS. Answer by emptying caches, because you can rebuild those.
part: Who cleans up
You create objects all the time and never delete them. Something has to decide when an object isn't needed any more.
Dart, Kotlin and Java use a **garbage collector**. It starts from the **roots**, things that are always alive, such as global variables and running functions. It follows every reference from there. What it can reach stays. Everything else is garbage and gets removed.
Swift uses **reference counting**. Each object counts how many others hold it, and it's removed when the count reaches zero. But if A holds B and B holds A, both counts stay at one forever. Swift programmers break such a **cycle** by marking one side `weak`, which means "I know you, but I don't keep you alive".
part: What a leak is
Neither system knows what you still **need**. They only know what is still **held**. A leak is the gap between the two: an object you're done with, held by something that lives longer.
The usual holder is a listener. Your screen says to a global session object: "call me when something changes". The session stores that function, the function belongs to the screen, and the screen holds its rows and pictures. Close the screen, and the chain is still there.
film: One forgotten listener
G box 2,4 36x40 Always alive
s chip 6,22 28x18 session object
~l chip 42,22 18x18 calls back
S box 64,4 34x58 Screen
r chip 68,20 26x11 rows
p chip 68,38 26x18 pictures 12 MB
c icon:search 4,54 30x34 Collector
> s hot :: The session lives as long as the app. A screen opens next to it.
> s plain; l show hot :: The screen adds a listener. The session now holds a function that belongs to the screen.
> l plain; S dim "Closed" :: The user goes back. The screen is closed, and you don't need it any more.
> c hot; s hot; l bad; S bad :: The collector starts at the session, follows the listener and reaches the screen. So the screen stays, with 12 MB of pictures.
> l hide; s plain; c plain; S dim :: Now with the listener removed when the screen closes. Nothing leads to the screen.
> c good; S hide; r hide; p hide :: The collector can't reach it, so everything in it is freed. One line of cleanup made the difference.
quiz: You closed a screen, but a timer still points to it. What stays in memory?
- Only the timer. :: The timer leads to the screen, and the screen leads to everything it holds.
- Nothing, the collector takes it. :: The collector only takes what nobody can reach.
* The whole screen, with its pictures. :: One forgotten pointer keeps everything behind it alive. That's a leak.
part: Reading the graph
A healthy memory graph looks like a saw. It climbs while garbage piles up and drops when the collector runs. High peaks alone mean little.
Look at the **low points**, right after a collection. If each one is higher than the one before while you repeat the same action, something is being kept. Then take a **heap snapshot**, a list of all living objects, and search for your screen's class. The tool shows the **retaining path**: the chain from a root to your object. The link that shouldn't be there is your bug.
quiz: Memory climbs while you use a screen. Which sign points to a leak?
* The low points keep rising, even after a forced collection. :: What stays after a collection is still held by something.
- The peaks are high. :: Peaks are often garbage that waits for the collector.
- The graph goes up and down. :: That's normal. Objects come, and the collector takes them.
part: A worked example
A wallet's payment screen uses 12 MB for pictures and listens to the session. A cashier opens it 40 times a day and never restarts the app.
With the leak, 40 copies stay alive: 40 × 12 = 480 MB. On a phone that ends the app at, say, 400 MB, it dies after about 33 payments. The fix is in the screen:
``` Dart
@override
void initState() {
  super.initState();
  session.addListener(_refresh);
}

@override
void dispose() {
  session.removeListener(_refresh);
  super.dispose();
}
```
Each line in `initState` that starts something has a partner in `dispose` that ends it.
part: Common mistakes
- **Trusting the collector to find leaks.** It removes what's unreachable. A leaked screen is reachable, so to the collector it looks useful.
- **Removing a different function.** `addListener(() => _refresh())` creates a new function, and you can't remove it later without keeping it. Pass the same named function both times.
ai: It adds a listener in the setup code and leaves the removal out, because the example it learned from was one screen long. Everything works, until someone opens that screen 40 times.
do: Make a leak, find it, and fix it. An emulator is enough.
1. In a Flutter test app, add a global `final session = ValueNotifier(0);`.
2. Create a `StatefulWidget` called `LeakyScreen` that calls `session.addListener(_refresh)` in `initState`. Give it a method `void _refresh() {}` and leave out `dispose`. Open it from a button with `Navigator.push`.
3. Run `flutter run`, and open the DevTools link that the terminal prints. Go to **Memory**.
4. Open and close the screen 30 times. Press **GC**, which forces a collection. Then take a snapshot in the **Diff Snapshots** tab.
5. Filter for `LeakyScreen`. You'll find about 30 living state objects. Select the class and look at its retaining path: it leads through the listener to `session`.
6. Add the `dispose` from the worked example, restart the app and repeat. The count should be zero, or one if the framework is still holding the last screen for a moment.
q: Memory goes up each time a screen opens, and comes back down after a while. Is that a leak?
a: No. That's garbage waiting for collection. Closing the screen makes its objects unreachable, but they stay until the collector runs, so the graph climbs and then drops.
A leak doesn't come down after a forced collection, because something still leads to the objects. Compare the low points of the graph, not the peaks.
got: You can find a leak with a heap snapshot and name the chain of references that holds the object.
ref: Android: manage your app's memory | https://developer.android.com/topic/performance/memory?hl=en
ref: Apple: responding to memory warnings | https://developer.apple.com/documentation/uikit/responding-to-memory-warnings
sim: leak

== mbg | 1 | Background work and its limits
what: On a phone, background time belongs to the system, because battery belongs to the user. You don't run in the background. You **ask**, and the system chooses the moment.
Choose by one question: who is waiting?
- **The user watches it happen** (music, navigation): a visible foreground service or background mode.
- **It must finish, the time doesn't matter** (upload, sync): a scheduled job with conditions, such as "on Wi-Fi".
- **It's nearly done:** ask for a few extra seconds.
Every job can be stopped halfway, so make it safe to run again.
know: A `Timer` in your app stops when the app is suspended. That's why "sync every five minutes" works on your desk and not in a pocket.
part: Why you can't simply keep running
Say twenty apps each wake the phone every minute to check for news. The battery is empty by evening.
So both systems took the decision away from apps. When your app leaves the screen, it's soon stopped or frozen, as described in [[mlife|the app lifecycle]]. A timer lives inside your process.
Instead, you describe the work and hand the description to the system. The system can then wait for a good moment and run the jobs of many apps **together**, so the phone wakes up once instead of twenty times.
part: Three kinds of work
**The user notices it.** Music, a route, a call. Android has the **foreground service**: your process keeps running and must show a notification. You declare its type, such as media playback or location. iOS has **background modes** for a short list of purposes. Both stores check whether you really need them. On Android 15 and later, a service of the data sync type gets a total of six hours in 24 hours. This applies to apps that target Android 15 or higher.
**It must happen, but not now.** Upload a receipt, sync the contacts. Use **WorkManager** on Android and **BGTaskScheduler** on iOS. You add **constraints**, conditions such as "has a network" or "is charging". WorkManager stores the job on disk, so it survives the end of your process and a restart of the phone.
**It's almost done.** The user pressed Send and then the home button. On iOS, you call `beginBackgroundTask` to get a little more time, and you must report when you've finished. For a big file, use a background URL session, where the system does the transfer for you.
quiz: An upload must finish, but nobody is waiting for it. What do you use?
- A visible foreground service. :: That's for work the user watches, such as music or navigation.
* A scheduled job with conditions. :: You say what it needs, such as Wi-Fi, and the system picks a good moment.
- A timer in the background. :: Your code doesn't run there, so the timer doesn't either.
part: What "scheduled" really means
A scheduled job has an **earliest** moment, not an exact one. On Android, periodic work can't repeat more often than every 15 minutes. If the phone lies still and unplugged, it enters **Doze**: jobs wait for a **maintenance window**, a short time when all waiting apps may work. The longer the phone sleeps, the further apart these windows are.
iOS says even less. You give an earliest date, and the system decides from things like battery and how often the person uses your app. If they swipe your app away in the app switcher, it won't be started for background tasks until they open it again.
film: A job waits for its window
J chip 2,6 30x18 job: every 15 minutes
S icon:shield 38,2 26x34 System
P icon:smartphone 70,2 28x34 In use
a fill 4,56 14x11 run
~b fill 24,56 14x11 run
~w box 44,46 52x26 Doze: jobs wait
~x chip 50,59 18x11 job
~c fill 76,80 20x11 run
t text 2,80 60x11 time goes this way
> J hot :: You asked for a sync every 15 minutes. The first run happens.
> J plain; S hot; b show good :: The phone is in use, so the system runs the second one a little late.
> P dim "Lying still"; S plain; w show; x show :: The phone now lies on a table, unplugged. It enters Doze.
> x bad "late" :: Fifteen minutes pass, and then thirty. The job is due, and the system holds it back.
> x hide; w dim; S hot; c show good :: A maintenance window opens. Your job runs now, together with those of other apps.
> S plain; J bad "not a clock" :: You asked for a minimum distance between runs. You never had a promise about the time.
part: Cut off halfway
A job can be stopped at any point: the network goes, time runs out, the phone switches off. The system will then start it again **from the beginning**.
So a job must be **idempotent**: running it twice has the same result as running it once. Give each upload its own ID and let the server ignore an ID it already knows. Save progress after each item.
quiz: The system stops your sync halfway. What makes that harmless?
- A longer time limit. :: You don't set it. The system does.
- Asking the user to keep the app open. :: That moves your problem to the user.
* The job can safely run again from the start. :: Every job can be cut off, so running it twice must do no damage.
part: A worked example
The wallet must upload receipts that were saved offline. Nobody is waiting, and it needs a network. On Android:
``` Kotlin
val online = Constraints.Builder()
  .setRequiredNetworkType(NetworkType.CONNECTED)
  .build()
val job = OneTimeWorkRequestBuilder<UploadWorker>()
  .setConstraints(online)
  .build()
WorkManager.getInstance(context).enqueueUniqueWork(
  "receipts", ExistingWorkPolicy.KEEP, job)
```
The first part is the condition. The second says which code to run. The last hands it over under a name, and `KEEP` means "if this job is already waiting, don't add a second one".
Now five receipts wait. The worker sends three, and the train enters a tunnel. The worker returns `Result.retry()`. Later it runs again and asks its database for receipts without the mark "sent". It finds two and sends those.
part: Common mistakes
- **A timer for background work.** It runs while you test with the app open. In a pocket, it stops.
- **Testing only with a cable.** A charging phone doesn't enter Doze, so all your jobs look punctual.
- **Making correctness depend on the job.** It may run hours late. Also sync when the app opens, and show the age of the data.
ai: It promises exact times: "runs every 10 minutes in the background". Android's periodic work has a minimum of 15 minutes and is delayed further when the phone sleeps. iOS promises no time at all.
do: Watch a timer die, then look at the system's own list. You need an emulator with Android 14 or later.
1. In a Flutter test app, add this to `main()`, with `import 'dart:async';`:
``` Dart
Timer.periodic(const Duration(seconds: 1),
    (t) => print('tick ${t.tick}'));
```
2. Start it with `flutter run --release`, so that no debugger is attached. In a second terminal, run `adb logcat -s flutter`. You'll see one tick each second.
3. Press the home button and wait two minutes. The ticks stop after about 70 seconds: Android spares the app you used last for a minute, then it counts as cached and is frozen ten seconds later. If you open two other apps, it goes faster.
4. Open the app again. The ticks go on, with a jump in the number.
5. Now see who does get to work. This lists jobs that apps have handed to the system:
``` In a terminal
adb shell dumpsys jobscheduler | grep "JOB #"
```
Each line is a job with its app. None of those apps needs to be running. The system starts them when it's time.
q: Product wants the balance refreshed every minute in the background. What do you say?
a: The system won't allow it: periodic work on Android starts at 15 minutes, and iOS promises no time. It would also use battery for a number that nobody is looking at.
Refresh when the app opens, send a push when something changes, and show how old the number is. That gives people a correct balance at the moment they look, which is the real wish behind the request.
got: You can choose the right tool for a task and tell a product manager what can't be promised.
ref: Android: background tasks overview | https://developer.android.com/develop/background-work/background-tasks?hl=en
ref: Apple: choosing background strategies | https://developer.apple.com/documentation/backgroundtasks/choosing-background-strategies-for-your-app
decide: Which kind of background work?
@1 Does the user see or hear it right now, such as music or a route?
Yes -> =A foreground service on Android, or the matching background mode on iOS. It shows a notification or an indicator, and the stores check that you really need it.
No -> 2
@2 Is it nearly finished, with only seconds left?
Yes -> =Ask for a little extra time, end it properly, and be ready to be cut off.
No -> 3
@3 Is it a large upload or download?
Yes -> =Hand it to the system: a background URL session on iOS, a data transfer job or WorkManager on Android. It goes on while your app is suspended.
No -> 4
@4 Does something on the server decide when it's needed?
Yes -> =Send a push, and do a small amount of work when it arrives. Never count on every push arriving.
No -> =A scheduled job with conditions: WorkManager on Android, BGTaskScheduler on iOS. The system chooses the time. Make the job safe to run twice.

== mbatt | 0 | Battery, radio and heat
what: Three things empty a battery: the **screen**, the **radio** and a **processor that never rests**. The radio is the one that surprises people. After it sends something, it stays awake for a while in case there's more. One tiny request can cost almost as much as a big one.
So **batch**: send ten small things together, not one at a time.
Heat matters too. A hot phone slows its processor down, so an app that's smooth for one minute can stutter after ten.
know: You've felt a phone get warm in a video call. The frame drops that follow may not come from your code at all. They come from the heat.
part: Why a sleeping phone lasts so long
A phone saves energy by switching parts off. With the screen dark and nothing to do, the processor sleeps almost all the time. 
So the useful question isn't "how much work does my app do?". It's "how often does my app **wake something up**?". A second of work once an hour hardly matters. The same second, cut into slices all through the hour, keeps the phone from ever sleeping deeply.
part: The radio stays awake after you're done
The **radio** is the chip that talks to the mobile network. It has a few power states: full power, a lower one and standby. Going from standby to full power is slow. Android's documentation gives a typical 3G example of around two seconds.
If the radio slept after every message, each new request would have to wait for that again. So it stays awake for some seconds after the last byte. This is the **tail time**. Its length depends on the network type and is set by the mobile operator, so you can't change it. Wi-Fi usually has a much smaller tail.
Every request starts the tail again, whatever its size. That's why the **number of separate moments** you send at matters more than the number of bytes.
film: Three sends or one?
A box 2,4 96x42 One at a time
a chip 6,16 18x11 send
~b chip 36,16 18x11 send
~c chip 66,16 18x11 send
~x fill 6,31 4x11
B box 2,52 96x42 One batch
~d chip 62,64 32x11 send all 3
~y fill 62,79 4x11
> a hot :: Time runs from left to right. The app sends one small event, and the radio wakes up.
> a plain; x show 28x11 hot :: The event is gone at once. The radio stays awake for its tail time, in case there's more.
> b show hot; x 58x11 :: Just before it can sleep, the next event arrives. The tail starts again.
> b plain; c show hot; x 88x11 bad "awake all the time" :: And again. Three tiny events kept the radio awake from start to end.
> c plain; d show hot; y show 32x11 good "one tail" :: The second app waited and sent all three together. Same bytes, one wake-up, one tail.
part: What the system does about it
Both systems collect work from many apps and run it together, so the phone wakes up once for all of them.
- **Android** has **Doze**. When the phone is unplugged, lying still and dark for a while, apps lose network access, and their jobs wait for a short **maintenance window**.
- **iOS** pauses your app soon after it leaves the screen. It decides itself when background tasks run, and Low Power Mode cuts them back further.
Work with this. Hand deferrable work to the system's scheduler (WorkManager on Android, BGTaskScheduler on iOS) and say what it needs, such as a network or a charger. When the server has news, let it send a push message, so that your app doesn't have to keep asking.
part: Heat slows everything down
Work becomes heat, and a phone has no fan. When it gets too hot, the system lowers the speed of the processor and the graphics chip. This is **thermal throttling**. A frame that took 6 ms can then take 12 ms with exactly the same code.
You can ask how hot it is: `PowerManager` reports a thermal status on newer Android versions, and `ProcessInfo.thermalState` does it on iOS. When it rises, do less: a lower camera resolution, fewer effects, no uploads.
part: A worked example
A wallet app records what people tap, 60 events in an hour, spread evenly. Say one send takes 1 second and the tail is 10 seconds. These are example numbers.
- **Each event at once:** 60 × (1 + 10) = 660 seconds. The radio is awake for 11 minutes.
- **A batch every 15 minutes:** 4 batches of 2 seconds each. 4 × (2 + 10) = 48 seconds.
The same events arrive, with less than a tenth of the radio time.
The payment itself doesn't wait for a batch. The user is looking at it, so it goes out at once. Batch only what nobody is waiting for.
part: Common mistakes
- **Asking the server every 30 seconds.** It looks harmless in code and the radio hardly rests. Use a push message, or ask only while the screen that needs it is open.
- **Forgetting to stop location or sensors.** The screen closes and the GPS keeps running.
- **Retrying at once when a request fails.** Wait longer after each failure.
- **Testing only on a cable.** The phone is charging and Doze never starts. Test unplugged, or simulate it as below.
ai: It polls. A request every 30 seconds looks harmless in code and keeps the radio busy all day. Ask it: "How many times per hour does this wake the radio, and who is waiting for the answer?"
do: Put a phone into Doze on purpose and watch your app. An Android emulator is enough.
1. Start your app, then turn the emulator's screen off with its power button.
2. Pretend it's unplugged, and force Doze:
``` In a terminal
adb shell dumpsys battery unplug
adb shell dumpsys deviceidle force-idle
```
3. The second command should report that the phone is now idle. Background requests of your app now fail or wait.
4. Put everything back:
``` In a terminal
adb shell dumpsys deviceidle unforce
adb shell dumpsys battery reset
```
5. Now search your code for timers and count the requests per hour while nobody touches the app. Each one that nobody waits for belongs in a batch.
q: Your analytics sends each event the moment it happens. Why is that worse than one batch per minute, with the same number of bytes?
a: Every send wakes the radio and restarts its tail time. Sixty sends spread over a minute keep it awake all minute. One batch lets it sleep for most of it. The bytes are the same, but the energy goes into being awake, not into the bytes.
got: You can look at a feature and say what it does to the battery before you measure it.
ref: Android: optimize network access | https://developer.android.com/develop/connectivity/network-ops/network-access-optimization?hl=en
ref: Android: Doze and App Standby | https://developer.android.com/training/monitoring-device-state/doze-standby?hl=en
ref: Apple: thermal state | https://developer.apple.com/documentation/foundation/processinfo/thermalstate-swift.enum
sim: radio

== mipc | 0 | How apps talk to each other
what: Sandboxed apps can't touch each other, so they pass messages through the system. This is **inter-process communication**, or IPC.
On Android the messages are **intents**, carried by a mechanism called **Binder**. On iOS they're **links**, share sheets, extensions and app groups.
Two rules follow. Messages are **small**: Android's Binder buffer is 1 MB for all calls in progress in your process. And messages are **untrusted**: anyone may have sent them.
know: Every plugin that opens the camera, the share sheet or a payment app does this. Your result comes back from another process.
part: Two locked rooms and a messenger
Each app runs in its own process, with memory that no other app can see ([[mproc|one app, one process, one sandbox]]). Still, a wallet has to open the camera, and a shop has to open the wallet.
So the sender turns the data into plain bytes. The system carries the bytes across, and the receiver builds a new object from them. The receiver has a **copy**.
part: How Android does it
An **intent** is a message that says what you want: "view this link", "take a picture". You can name the exact app (**explicit**) or only describe the job (**implicit**). For an implicit one, the system looks for apps that said in their manifest that they can do it. The manifest is the file that describes your app to the system. The entry there is an **intent filter**.
A part of your app that others may start is **exported**. If your app targets Android 12 or higher, you have to write `android:exported` yourself for every part with an intent filter. Each one that says `true` is a door to the outside.
Underneath, Binder carries the bytes. It also tells the receiving process which app is calling, and the caller can't fake that.
part: How iOS does it
iOS has fewer doors, and each has its own shape:
- A **universal link** is a normal web address that opens your app. A file on your website confirms that the two belong together. Android has the same idea under the name **app links**.
- A **custom scheme** such as `wallet://` has no such proof. Another app can claim the same word.
- An **extension**, for example in the share sheet, is a small separate program with its own process. It shares files with your app through an **app group**, a folder that both may open.
part: Why the message must be small
Binder copies messages into a buffer of 1 MB, and all calls in progress in your process share it. A photo doesn't fit.
The answer is to send a **reference**. The big thing stays in a file, and the message contains only its address. On Android that's a **content URI**, given together with permission to open just that file.
film: A photo through a small door
W box 2,4 28x92 Your app
B box 36,4 28x44 Buffer 1 MB
C box 70,4 28x92 Camera app
F box 36,54 28x42 A file
p chip 72,20 24x18 photo 3 MB
~r chip 4,20 24x18 file address
> p hot :: The camera app has taken your photo. It has to get to your app somehow.
> p 38,20 bad "too big" :: First try: put the photo in the message. It's bigger than the buffer, so the call fails with an error.
> p 72,20 plain "photo 3 MB"; r show hot :: Second try. This time your app starts by making an empty file and taking its address.
> r 38,20 :: Only the address goes through the buffer. It's a few dozen bytes.
> r 72,44; p 38,72 good "photo" :: The camera app opens the address and writes the photo straight into the file.
> r 4,20 good "done" :: A tiny "done" comes back, and your app reads the file. Send the address, not the thing.
part: Every message is from a stranger
An exported screen can be started by any app on the phone, with any values in it. A link can come from any web page or chat. So the values are **input**, just like text that someone types.
- Check the type, the length and the allowed values before you use them.
- Let a message **open** a screen, but never let it **finish** something. Show the payment and ask the user to confirm it.
- On Android, a **pending intent** lets another app send a message in your name later. Create it with `FLAG_IMMUTABLE`, so nobody can fill in other values.
part: A worked example
A shop app opens your wallet with `https://pay.example.com/p?order=77&amount=500`. Then it wants to know whether the payment went through.
1. The system sees that the address belongs to the wallet and starts it, with the link as input.
2. The wallet uses only the order number. It asks its **server** what order 77 costs. The amount in the link could have been changed on the way.
3. The user sees "900 to Example Shop" and confirms with a fingerprint.
4. The wallet returns "paid" to the shop app.
5. The shop app shows "Checking" and asks the **shop's server**. That server hears from the payment service directly. Only then are the goods sent.
part: Common mistakes
- **Putting a picture or a long list in an intent.** It works with small test data and fails with `TransactionTooLargeException` later. Send an id or a content URI.
- **Exporting a screen only to make a build error go away.** Now every app can open it. Use `false` unless another app really needs it.
- **Sending secrets through a custom scheme.** Another app may be listening to that word. Use a verified link, and still keep tokens out of it.
ai: It puts a whole photo or a long list into an intent. It works with a small test picture and crashes with a real one. It also trusts what comes back. Ask it: "What if a stranger's app sent this?"
do: Knock on the doors of your own app. You need an Android emulator with your app on it. Replace the names with yours.
1. List what your app offers to others. Look for the part called "Activity Resolver Table":
``` In a terminal
adb shell dumpsys package com.example.wallet
```
2. Send a link to your app, with a value that makes no sense:
``` In a terminal
adb shell am start -a android.intent.action.VIEW \
  -d "wallet://pay?amount=-5" com.example.wallet
```
3. Watch the app. If the terminal says "unable to resolve Intent", your app doesn't accept such links, so use an address from its own list. An error message in the app is good. A crash, or a payment screen that shows -5, is a bug.
4. For every door on the list, write down who needs it. Set `android:exported="false"` where the answer is "nobody", but leave the launcher screen open.
q: Another app returns "payment successful" to your app. What do you do with that?
a: Treat it as a hint. Ask your own server whether the payment happened. The message passed through a phone you don't control, and any app could have sent it. Your server hears it from the payment service directly.
got: You can list every door into your app that another app can knock on, and say what you check at each one.
ref: Android: intents and intent filters | https://developer.android.com/guide/components/intents-filters?hl=en
ref: Android: when a transaction is too large | https://developer.android.com/reference/android/os/TransactionTooLargeException?hl=en
ref: Android: the risk of exported components | https://developer.android.com/privacy-and-security/risks/android-exported?hl=en
ref: Apple: supporting associated domains | https://developer.apple.com/documentation/xcode/supporting-associated-domains
seq: W Wallet smartphone; O System shield; C Camera_app eye
W>O I need a photo :: You don't open the camera app. You describe what you want.
O>C start, write to this file :: The system finds an app that can do it and starts its process.
O# the wallet may be killed now :: The camera needs a lot of memory, and your app is in the background.
C>O done, here's the reference :: The answer is a small reference, not twelve megapixels.
O>W result: a file reference :: The system may have to start your app again to deliver this.
W# check type and size :: The file came from another app. Check it before you use it.
C!O the full photo as bytes :: The tempting version. It's over the message limit, and the app crashes.

== mbuild | 0 | From source to installed app
what: The phone never sees your source. A chain of tools turns it into a package.
- **Compile:** Kotlin becomes bytecode (DEX) and Swift becomes machine code. Dart becomes machine code in a release.
- **Shrink:** unused code goes, and names are shortened. On Android a tool called **R8** does this.
- **Package and sign:** code, pictures and a manifest go into one file, sealed with your key.
- **Install:** the store sends each phone only the parts it needs.
Android finishes some compiling **on the phone**: it runs bytecode, watches what's used often, and compiles that ahead of time.
know: "Works in debug, crashes in release" is often this chain. The shrinker removed something that was only found by its name.
part: Compile: two kinds of output
A processor understands only **machine code**, very small instructions made for one type of chip. Something has to translate your source into it. The question is when.
- **Ahead of time (AOT):** everything is translated on the build machine. It starts fast, but you need a copy for each type of chip. Swift works like this, and so does Dart in a release.
- **Just in time (JIT):** the program is translated while it runs. A debug build of Flutter does this, which is why hot reload works and why debug is slow.
- **Android's middle way:** Kotlin and Java become **bytecode**, instructions for an imaginary chip. The phone's **runtime**, called ART, turns them into real ones.
part: Shrink: what can be removed?
Most of an app comes from libraries, and you use a small part of them. The shrinker starts at the entry points, such as your screens in the manifest. It follows every call from there. What it never reaches, it deletes. Then it gives the rest short names, so `PaymentParser` becomes `a`.
There's one blind spot. Some code looks up a class by a **text name** while the app runs. This is called **reflection**, and some JSON libraries work that way. The shrinker sees a piece of text there, not a call. You have to tell it, with a **keep rule**.
film: The class that nobody called
A box 2,4 96x56 Code in your app
a chip 6,20 26x11 start
b chip 36,20 28x11 pay screen
d chip 67,20 28x11 old helper
c chip 36,42 28x11 PayParser
R icon:hammer 4,64 24x34 R8
~k chip 36,72 28x18 keep rule
> R hot; a good :: R8 begins at the entry point of the app. This is surely needed.
> b good :: It follows the calls. The start code opens the pay screen, so that stays too.
> d bad "removed" :: No call leads to the old helper. R8 deletes it, and that's right.
> d hide; c bad "removed" :: No call leads to PayParser either. The pay screen looks it up by its name, as text. R8 can't see that.
> b bad "crash"; c hide :: The release build runs. The pay screen asks for "PayParser" and nothing is there.
> k show hot; c show good "PayParser"; b good "pay screen" :: A keep rule tells R8 about the hidden link. One line for one class, and shrinking stays on.
part: Package and sign
Code, pictures and the manifest go into one file: an **APK** or an **app bundle** on Android, an **IPA** on iOS. All are zip files inside.
Then the file is **signed**. The tool computes a fingerprint of the content and seals it with your **private key**, a secret that only you hold. Change one byte and the seal no longer fits.
- **Android** uses the signature to recognise you. An update is accepted only if it's signed with a key that the installed app trusts. With Play App Signing, Google keeps that key and you sign uploads with another one.
- **iOS** runs only code whose signature leads back to Apple. That's what certificates and provisioning profiles are for.
part: The last step happens on the phone
Play builds a package for each phone from your bundle: one chip type, one screen density, the user's languages. Apple does something similar and calls it thinning.
On Android, ART then translates bytecode while the app runs and notes which parts run often. Later, when the phone is idle and charging, it compiles those parts ahead of time. A **baseline profile** is such a list that you ship with the app, so even the first launch has the important code ready. Android's documentation speaks of about 30% faster code execution from the first launch.
part: A worked example
A wallet works in debug. In the release, the payment screen crashes with `ClassNotFoundException: com.example.PayParser`.
1. **What differs?** The release is shrunk. The error says that a class is missing, so R8 is the first suspect.
2. **Who needs it?** A search finds the full name inside a text, in a settings file of a library. No code calls it.
3. **The fix** is one rule in `proguard-rules.pro`:
``` Keep rule
-keep class com.example.PayParser { *; }
```
4. **What it means:** keep this class, its name and everything in it (`{ *; }`).
5. **The proof:** build the release again and open the payment screen.
part: Common mistakes
- **Testing only the debug build.** Shrinking happens in the release, so test that.
- **Throwing away the name map.** Crash reports then say `a.b.c`. Store R8's `mapping.txt` and the Dart or iOS symbols of each release.
- **Hiding a secret in the code.** Short names don't protect text. Anyone can unzip the package and read it, so keep secrets on your server.
- **Losing the signing key.** Without it you may not be able to update your app. Keep a safe copy, and use the store's key service.
ai: When a release crashes, it suggests switching shrinking off. The fix is one keep rule for the class that's found by name. Ask it: "Which class is missing, and who looks it up?"
do: Open your own package. These steps are for a Flutter app on Android and need no phone.
1. Build a release:
``` In the project folder
flutter build apk --release
```
2. List its files by size. The largest are at the end, and the last line is the total:
``` In the project folder
unzip -l build/app/outputs/flutter-apk/app-release.apk \
  | sort -n | tail -12
```
3. Find these: `libapp.so` is your Dart code, and `libflutter.so` is Flutter's engine. `classes.dex` is Kotlin and Java bytecode. `flutter_assets` holds your pictures and fonts.
4. Notice that `libapp.so` appears more than once, in folders such as `arm64-v8a` and `x86_64`. That's one copy per chip type. A phone needs only one.
q: Why is an app often faster a few days after it was installed on Android?
a: The system has seen which code runs often and compiled it ahead of time while the phone was idle. A baseline profile ships that knowledge with the app, so the first launch is fast as well.
got: You can open an unknown app package and explain what each part is for.
ref: Android: the runtime and its compilers | https://source.android.com/docs/core/runtime
ref: Android: enable app optimization with R8 | https://developer.android.com/build/shrink-code?hl=en
ref: Android: sign your app | https://developer.android.com/studio/publish/app-signing?hl=en
ref: Android: baseline profiles | https://developer.android.com/topic/performance/baselineprofiles/overview?hl=en
arch: S Source file-text 0,0; C Compiler cpu 1,0; R Shrinker minus 2,0; P Package box 2,1; T Store globe 1,1; D Phone smartphone 0,1
S>C code + libraries :: Most of it isn't yours. Libraries are usually the larger part.
C>R bytecode or machine code :: Now it's something a machine can read, and so can an attacker.
R>R drop what nobody calls :: Unused code goes and names become short. Code found only by name gets lost here.
R>P add pictures, sign it :: The signature proves who built it. Change one byte and it no longer fits.
P>T upload :: You give the store everything, for every kind of phone.
T>D only what this phone needs :: One language, one screen density, one processor type.
D>D compile the busy parts :: Android watches what runs often and turns it into machine code.
