== mproc | 1 | One app, one process, one sandbox
what: The system starts each app in its own **process**, with its own memory. It also gives the app its own identity and a private folder that other apps can't open. That box is the **sandbox**.
Everything outside the box goes through the system: the camera, the network, other apps, the keyboard. The system checks each request and can say no.
A process isn't your app. It's a room the system lends you, and it can take the room back at any time.
know: You've used a permission dialog and a private app folder. Both are the sandbox at work. On Android each app gets its own Linux user. On iOS the kernel enforces a profile for each app.
ai: It writes to a path or reads another app's data as if the phone were a laptop. It works on an emulator with old settings and fails on a real phone.
do: On an emulator, open `adb shell` and run `ps -A`. Find your app, its process number and its user. Start a second app and compare. Then try to list the first app's private folder from the shell.
q: Two of your own apps are installed on one phone. Can one read the other's database file directly?
a: No. Each has its own sandbox, even with the same developer. They have to share on purpose, for example through a content provider on Android or an app group on iOS.
got: You can draw what's inside your process, what's outside it, and who stands at the door.
ref: Android: the application sandbox | https://source.android.com/docs/security/app-sandbox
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
ai: It saves data in the "app is closing" callback. That callback often never comes: a suspended app is simply removed.
do: Log every lifecycle event with a timestamp. Then take a call, open the app switcher, lock the phone, swipe the app away and rotate. Write down which events you got, and which you expected but didn't get.
q: Why is "save when the app closes" a bug?
a: There's no reliable closing event. The system can remove a background app without running any more of your code. Save when the user changes something or when you leave the foreground.
got: You can say for any moment whether your code is allowed to run, and what will happen to unsaved work.
ref: Android: processes and app lifecycle | https://developer.android.com/guide/components/activities/process-lifecycle?hl=en
ref: Apple: managing your app's life cycle | https://developer.apple.com/documentation/uikit/managing-your-app-s-life-cycle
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
ai: It keeps the draft in a view model or a store in memory and calls it saved. That survives a rotation. It doesn't survive the end of the process.
do: Fill half of a form in your app and press home. Run `adb shell am kill <your package>`, then come back through the app switcher. Fix every field that's empty.
q: Which state should come back after the system killed the app, and which shouldn't come back after the user swiped it away?
a: After a system kill, the user never left as far as they know, so everything should return: screen, scroll, draft. After a swipe they closed it on purpose, so a fresh start is fine. Real data stays in both cases.
got: You test process death on every form you build, and you can name the home of each piece of state.
ref: Android: saving UI state | https://developer.android.com/topic/libraries/architecture/saving-states?hl=en
ref: Flutter: restoring state on Android | https://docs.flutter.dev/platform-integration/android/restore-state-android
sim: death

== mmem | 1 | Memory, leaks and the killer
what: Phones have little memory and no patience. When memory runs short, the system ends background apps first. If the app on screen asks for too much, it ends that too, and the user calls it a crash.
Unused objects are cleaned up for you, but only when **nothing points to them**. A **leak** is something forgotten that still holds on: a listener, a timer, a callback in a long-lived object. It keeps a whole screen and its pictures alive.
Android runs a **garbage collector** that searches for unreachable objects. Swift counts **references**, so two objects that hold each other never reach zero.
know: `dispose()` exists for this. A stream subscription you forget to cancel keeps its screen in memory for as long as the stream lives.
ai: It adds a listener in the setup code and leaves the removal out, because the example it learned from was one screen long. Everything works, until someone opens that screen 40 times.
do: Open and close one screen 30 times with a memory profiler attached. Force a garbage collection and count how many copies of the screen are left. The right answer is zero.
q: Memory goes up each time a screen opens, and comes back down after a while. Is that a leak?
a: No. That's garbage waiting for collection. A leak doesn't come down after a forced collection. Look at the low points of the graph, not the peaks.
got: You can find a leak with a heap snapshot and name the chain of references that holds the object.
ref: Android: manage your app's memory | https://developer.android.com/topic/performance/memory?hl=en
ref: Apple: responding to memory warnings | https://developer.apple.com/documentation/uikit/responding-to-memory-warnings
sim: leak

== mbg | 3 | Background work and its limits
what: On a phone, background time belongs to the system, because battery belongs to the user. You don't run in the background. You **ask**, and the system chooses the moment.
Choose by one question: who is waiting?
- **The user watches it happen** (music, navigation): a visible foreground service or background mode.
- **It must finish, the time doesn't matter** (upload, sync): a scheduled job with conditions, such as "on Wi-Fi".
- **It's nearly done:** ask for a few extra seconds.
Every job can be stopped halfway, so make it safe to run again.
know: A `Timer` in your app stops when the app is suspended. That's why "sync every five minutes" works on your desk and not in a pocket.
ai: It promises exact times: "runs every 10 minutes in the background". Android's periodic work has a minimum of 15 minutes and is delayed further when the phone sleeps. iOS promises no time at all.
do: Schedule a sync job that writes a timestamp to a file. Leave the phone on a table overnight. In the morning, compare the times you asked for with the times you got.
q: Product wants the balance refreshed every minute in the background. What do you say?
a: The system won't allow it, and nobody is looking. Refresh when the app opens, send a push when something changes, and show how old the number is. That's what they really need.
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
know: You've felt a phone get warm in a video call. The frame drops that follow aren't in your code. They're in the physics.
ai: It polls. A request every 30 seconds looks harmless in code and keeps the radio awake all day.
do: Use your app for ten minutes on battery with the system's energy or power profiler open. Find the longest stretch in which the radio never sleeps, and find out who keeps it awake.
q: Your analytics sends each event the moment it happens. Why is that worse than one batch per minute, with the same number of bytes?
a: Every send wakes the radio and restarts its waiting time. Sixty sends spread over a minute keep it awake all minute. One batch lets it sleep for most of it.
got: You can look at a feature and say what it does to the battery before you measure it.
ref: Android: optimize network access | https://developer.android.com/develop/connectivity/network-ops/network-access-optimization?hl=en
ref: Android: Doze and App Standby | https://developer.android.com/training/monitoring-device-state/doze-standby?hl=en
sim: radio

== mipc | 0 | How apps talk to each other
what: Sandboxed apps can't touch each other, so they pass messages through the system. This is **inter-process communication**, or IPC.
On Android the messages are **intents**, carried by a mechanism called **Binder**. On iOS they're **links**, share sheets, extensions and app groups.
Two rules follow. Messages are **small**: Android's Binder buffer is 1 MB for all calls in progress in your process. And messages are **untrusted**: anyone may have sent them.
know: Every plugin that opens the camera, the share sheet or a payment app does this. Your result comes back from another process.
ai: It puts a whole photo or a long list into an intent. It works with a small test picture and crashes with a real one.
do: Send a text of 100 KB, then one of 2 MB, from one screen or app to another through the system. Read the crash. Then send only a file reference.
q: Another app returns "payment successful" to your app. What do you do with that?
a: Treat it as a hint. Ask your own server whether the payment happened. The message passed through a phone you don't control.
got: You can list every door into your app that another app can knock on.
ref: Android: intents and intent filters | https://developer.android.com/guide/components/intents-filters?hl=en
ref: Android: when a transaction is too large | https://developer.android.com/reference/android/os/TransactionTooLargeException?hl=en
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
know: "Works in debug, crashes in release" is this chain. The shrinker removed something that only reflection was using.
ai: When a release crashes, it suggests switching shrinking off. The fix is one keep rule for the class that's found by name.
do: Build a release of your app and open it as a zip file. Find the code, the pictures, the native libraries and the manifest. Say which part is the largest, and why.
q: Why is an app often faster a few days after it was installed on Android?
a: The system has seen which code runs often and compiled it ahead of time while the phone was idle. A baseline profile ships that knowledge with the app, so the first launch is fast as well.
got: You can open an unknown app package and explain what each part is for.
ref: Android: the runtime and its compilers | https://source.android.com/docs/core/runtime
ref: Android: enable app optimization with R8 | https://developer.android.com/build/shrink-code?hl=en
arch: S Source file-text 0,0; C Compiler cpu 1,0; R Shrinker minus 2,0; P Package box 2,1; T Store globe 1,1; D Phone smartphone 0,1
S>C code + libraries :: Most of it isn't yours. Libraries are usually the larger part.
C>R bytecode or machine code :: Now it's something a machine can read, and so can an attacker.
R>R drop what nobody calls :: Unused code goes and names become short. Code found only by name gets lost here.
R>P add pictures, sign it :: The signature proves who built it. Change one byte and it no longer fits.
P>T upload :: You give the store everything, for every kind of phone.
T>D only what this phone needs :: One language, one screen density, one processor type.
D>D compile the busy parts :: Android watches what runs often and turns it into machine code.
