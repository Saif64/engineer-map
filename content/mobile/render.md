== mmain | 1 | The main thread
what: One thread draws the screen and handles touches. It takes work from a queue, one piece at a time. While it's busy with your work, it can't draw and it can't answer a finger.
A short block drops frames. A long one looks like a frozen app. After **5 seconds** without a reaction to a touch, Android shows "App isn't responding".
The rule: on the main thread, only decide and draw. Files, parsing, big loops and encryption go elsewhere.
know: `async` doesn't move work to another thread. Decoding a big JSON inside an async function still blocks the screen, just a little later.
part: Why only one thread draws
Imagine two threads changing the same screen. One removes a row while the other is measuring it.
Nearly all toolkits chose a simpler rule: **one thread owns the screen**. Only it may change what you see. That's the **main thread**, also called the UI thread. The price is that this one thread must never be kept busy.
In Flutter, your Dart code runs in the main **isolate**, a worker with its own memory. It builds and lays out your widgets. A separate raster thread turns the result into pixels.
part: A queue and a loop
The main thread runs a loop, the **event loop**. It takes the next item from a queue, runs it to the end, and takes the next one. The items are touches, timers, answers from the network, and "draw a frame".
"To the end" is the important part. The loop can't pause your function because a finger touched the screen.
film: One long job in the queue
Q box 2,4 62x34 Waiting
a chip 6,19 16x11 touch
b chip 24,19 16x11 draw
c chip 42,19 18x11 parse
M box 2,46 62x46 Main thread
T box 70,4 28x88 Screen
s chip 73,40 22x18 moves
> Q hot :: Three items wait for the main thread: a touch, a frame to draw, and a big file to parse.
> Q plain; a 8,66 hot; s good :: The touch takes a millisecond. The loop moves on to the next item.
> a hide; b 8,66 hot :: Drawing takes a few milliseconds. The screen moves smoothly.
> b hide; c 8,66 bad "parse"; s bad "stands still" :: Now parsing starts, and it takes 900 ms. The thread can't do anything else until it ends.
> a 6,19 show plain; b 24,19 show plain; Q bad :: The user taps, and a new frame is due. Both wait behind the parsing. The app looks frozen.
> c 42,66 good "away"; a 8,66 hot; Q plain; s good "moves" :: If another thread or isolate does the parsing, the main thread is free, and the tap is handled at once.
quiz: The main thread is busy with a big sum for one second. The user taps a button. What happens?
* The tap waits in the queue. :: One thread handles touches and your work, one piece at a time.
- The tap interrupts the sum. :: Nothing interrupts it. The loop takes the next piece only when this one is done.
- Another thread answers the tap. :: Only the main thread handles touches.
part: How long is too long
- **More than one frame**, about 16 ms on a 60 Hz screen: an animation stutters.
- **A few hundred milliseconds:** a tap feels ignored. Apple calls this a **hang**.
- **5 seconds** without a reaction to a touch: Android reports an **ANR**, "application not responding", and may offer to close the app. iOS shows no such dialog, but a **watchdog** ends apps that block for too long at moments such as the start.
part: Waiting is free, working isn't
There are two reasons why a function takes long, and they need different answers.
**Waiting:** the network or the disk is busy, and your code has nothing to do. `await` is right here. It puts the rest of the function aside and gives the thread back to the loop. When the answer comes, the rest goes into the queue as a new item.
**Working:** the processor calculates. Parsing, sorting, encrypting. `await` doesn't help, because somebody has to do the calculation, and `async` alone doesn't change who. You have to name another worker: `Isolate.run` in Dart, `Dispatchers.Default` with coroutines in Kotlin, a background queue or a task off the main actor in Swift.
quiz: Which of these blocks the main thread?
- Waiting for a file with `await`. :: While it waits, the thread goes back to the loop and is free.
- Waiting for the server with `await`. :: Waiting costs the thread nothing.
* Sorting 200,000 rows after the `await`. :: That's real work, and it runs on the main thread unless you move it.
part: A worked example
The wallet loads a year of payments. The answer is 5 MB of JSON.
``` Dart
Future<List> load() async {
  final text = await fetchText();   // waiting
  return jsonDecode(text) as List;  // working
}
```
`fetchText` stands for your network call. It takes 800 ms, and the screen stays smooth, because the thread is free. `jsonDecode` takes, for example, 120 ms on a cheap phone. At 60 frames per second, that's about seven missed frames. The spinner stops, right before the list appears.
The repair changes one line:
``` Dart
  return Isolate.run(() => jsonDecode(text) as List);
```
Now another isolate does the 120 ms. The spinner keeps turning, and the back button works.
part: Common mistakes
- **"It's async, so it's in the background."** Everything between two `await`s runs on the thread that called it. Ask where the loop runs.
- **Moving tiny jobs.** Starting an isolate for 1 ms of work costs more than it saves. Measure first.
- **Changing the screen from a background thread.** Android usually throws an exception, and iOS can behave strangely. Return the result and let the main thread show it.
ai: It wraps heavy work in `async` or a coroutine and says it's in the background. Ask it which **thread** runs the loop.
do: Freeze a screen and free it again. An emulator is enough, since you only compare.
1. In a Flutter test app, import `dart:convert` and `dart:isolate`. Add this outside any class:
``` Dart
final big = jsonEncode(List.generate(300000,
    (i) => {'id': i, 'name': 'payment $i'}));

Future<void> here() async => jsonDecode(big);
Future<void> away() => _decode(big);
Future<void> _decode(String s) async {
  await Isolate.run(() => jsonDecode(s).length);
}
```
2. Put a `CircularProgressIndicator()` on the screen, with two buttons below that call `here` and `away`.
3. Press the first button once to create the text, and wait. Press it again and watch the spinner. It stops for a moment, although the function is marked `async`.
4. Press the second button. The spinner keeps turning while the same work happens.
q: A function awaits a file and then sorts 200,000 rows. Which part hurts the screen?
a: The sort. While waiting for the file, the thread is free, because `await` gives it back to the loop.
The sort is real work, and it runs on whatever thread continues after the `await`. That's the main one unless you moved it, so nothing else can happen until all 200,000 rows are in order.
got: You can point at a line of code and say which thread runs it and for how long.
ref: Android: keep your app responsive | https://developer.android.com/topic/performance/vitals/anr?hl=en
ref: Apple: understanding hangs in your app | https://developer.apple.com/documentation/xcode/understanding-hangs-in-your-app
sim: jam

== mframe | 1 | The frame budget
what: The screen asks for a new picture at a fixed beat: 60 times a second is one every **16.7 ms**, and 120 times is one every **8.3 ms**. Miss the beat, and the old picture stays for one more. That's **jank**.
Being late by a little costs as much as being late by a lot: either way, you wait for the next beat.
Averages hide this. An average of 9 ms can contain one frame of 60 ms, and the finger feels only that one.
know: You've seen the red bars in a performance overlay. Each one is a frame that took longer than its budget.
part: A film made while you watch
Movement on a screen is an illusion. You see still pictures, each a little different from the last, and your brain connects them.
The screen sets the beat. A 60 Hz screen shows a new picture 60 times a second, and it won't wait for you. The signal for each beat is called **VSYNC**. Between two beats lies your **budget**: 1000 ms ÷ 60 = 16.7 ms.
part: What has to fit in
One frame is a small production line:
1. **Input and animation:** where is the finger, how far is the movement?
2. **Build:** your code says what the screen should contain.
3. **Layout:** each element gets a size and a position.
4. **Paint:** the drawing commands are recorded.
5. **Raster:** the commands become pixels, mostly on the graphics chip, the **GPU**.
In Flutter, steps 1 to 4 run on the UI thread and step 5 on the raster thread. Native Android has a similar split between its main thread and its RenderThread. The two can overlap: while one draws picture 7, the other prepares picture 8. So each of them has about one beat for its part.
quiz: A 120 Hz screen asks for a new picture every…
- 16.7 ms :: That's the beat of a 60 Hz screen.
* 8.3 ms :: 1,000 ms divided by 120. Twice the beats, half the time.
- 120 ms :: 120 is how often per second, not how long.
part: Late is late
The finished picture can only be shown on a beat. If you're done 1 ms after it, your picture waits for the next one. That's **jank**.
In practice, systems keep a finished picture or two in reserve. This is called **buffering**. It hides a single small delay. If every frame is slightly too slow, the reserve shrinks a little each time until it's empty, and then one beat is missed. The reserve has a price: the screen follows the finger a bit later.
film: Missing the beat by a little
S icon:monitor 2,2 24x36 Screen
p chip 32,8 32x18 shows picture 1
A box 2,46 30x14 Beat 1
B box 35,46 30x14 Beat 2
C box 68,46 30x14 Beat 3
~x fill 4,64 20x11 pic 2
~y fill 37,64 30x11 pic 3
~z fill 70,78 20x11 pic 4
> S hot; A hot :: The screen shows picture 1. You have one beat, 16.7 ms, to make picture 2.
> S plain; x show good :: Picture 2 takes 11 ms. It's ready before the beat ends.
> A plain; B hot; p "shows picture 2" :: On the beat, the screen changes to picture 2. Now you start on picture 3.
> y show bad :: Picture 3 takes 17 ms. It's ready a moment after the beat.
> B plain; C hot; p bad "picture 2 again" :: The screen can't wait. It has nothing new, so it shows picture 2 again.
> C plain; z show good; p plain "shows picture 3" :: Picture 3 appears one full beat late. Being late by 0.3 ms cost 16.7 ms.
quiz: Your frame is ready 0.3 ms after the beat. What does the user see?
- A picture that is 0.3 ms late. :: The screen doesn't take pictures between two beats.
* The old picture for one more beat. :: Late is late. A little costs as much as a lot.
- Half of the new picture. :: The screen shows a finished picture, or the old one again.
part: Why the average lies
Take 100 frames. 99 need 8 ms and one needs 100 ms. The average is 8.9 ms, which looks excellent. But everyone saw the one that stood still for six beats.
So count **late frames**, or look at **percentiles**. "The 99th percentile is 24 ms" means that 99 of 100 frames took 24 ms or less, and one in a hundred took longer.
part: A worked example
The wallet's payment list stutters. You record ten seconds of scrolling on a 60 Hz phone, which is 600 frames. 570 are on time, 30 are late. That's 5 percent, or three hiccups a second.
All late frames look alike: raster takes 4 ms, layout 3 ms, and build 14 ms. So the graphics chip is innocent. Inside build, each new row formats its date and amount from raw text, and that costs 9 ms in total.
You format the values once, when the data arrives. Build falls to 5 ms. The UI thread now needs 5 + 3 = 8 ms, and the second recording has 2 late frames.
Then you try a 120 Hz phone. Its budget is 8.3 ms, so your 8 ms barely fits.
part: Common mistakes
- **Judging a debug build.** Debug builds are much slower. Use a profile or release build, or you'll chase problems that users don't have.
- **Reporting frames per second.** One number for a whole second hides the single bad frame. Report how many were late, and by how much.
ai: It answers "make it faster" with small changes everywhere. Without a trace nobody knows which part of the frame is late.
do: See your frames as bars. Flutter's profile mode needs a real phone, but the desktop works too.
1. In a Flutter project, set `showPerformanceOverlay: true` on your `MaterialApp`.
2. Run `flutter run --profile` with a phone connected. Without one, use `flutter run --profile -d macos`, or `windows` or `linux`. The project needs that platform, which new projects have by default.
3. You'll see two graphs. One is the raster thread, the other the UI thread. Each bar is a frame, and a red bar was too late.
4. Scroll your longest list for ten seconds and count red bars. Note which graph they're in.
5. Now add a fault on purpose. Put this at the start of the row's `build` method:
``` Dart
final w = Stopwatch()..start();
while (w.elapsedMilliseconds < 5) {}
```
6. Run it again and scroll fast. The UI graph turns red, and the raster graph hardly changes. Remove the loop.
q: Your frames take 17 ms on a 60 Hz screen. How many frames per second do people see?
a: In the simplest design about 30. Each picture is ready 0.3 ms after the beat, so it waits for the next one and every picture is shown for two beats.
Real phones keep a finished picture in reserve. Each frame uses up 0.3 ms of that reserve, and after about 50 frames a whole beat is gone. So they stay near 60 and drop one about every second. You feel that as a regular hiccup.
got: You can turn "it feels slow" into a number of late frames and a place in the trace.
ref: Android: slow rendering | https://developer.android.com/topic/performance/vitals/render?hl=en
ref: Android: how VSYNC works | https://source.android.com/docs/core/graphics/implement-vsync
sim: frames

== mstart | 1 | App start, tap to first screen
what: A **cold start** builds everything from nothing: the process, the runtime, your libraries, the first screen, the first data. A **warm** or **hot** start finds part of it still in memory.
Two numbers matter: when the **first frame** appears, and when the screen is **useful**. A quick empty screen that loads for three seconds isn't fast.
The usual cause of a slow start is simple: every library wants to be set up first. Most of them can wait.
know: Look at your `main()`. Every `await` before the first frame is time that people spend looking at a logo.
part: What happens after the tap
When the app isn't in memory, a tap on the icon starts a chain. Nothing in it can be skipped:
1. The system creates a process for your app.
2. It loads your code and your libraries, and starts the **runtime**, the part that executes your language. In a Flutter app, that includes the Flutter engine.
3. Your start code runs: `Application.onCreate` on Android, the app delegate on iOS, `main()` in Dart.
4. The first screen is built, laid out and drawn.
5. The first real data arrives.
That's a **cold start**. In a **warm start**, some of it still exists, for example the process, and only the screen is rebuilt. In a **hot start**, everything is in memory and the app only comes to the front. The cold one is the slowest, so that's the one to measure.
Until your first frame is ready, the system shows a start screen, usually your logo. It hides an empty screen, but it doesn't make anything faster.
part: Two numbers, not one
**Time to initial display** ends with the first frame. **Time to full display** ends when the user can do what they came for. Android's own measurement sees only the first. For the second, your app has to say "now", by calling `reportFullyDrawn()`.
You need both. If you only improve the first, you're tempted to show an empty screen early. If you only watch the second, people stare at a logo and tap again.
Android's quality reports call a cold start excessive when the first frame takes 5 seconds or longer. That's a limit for alarm, not a goal.
quiz: An empty screen appears at once, then loads for three seconds. Is that a fast start?
- Yes, the first frame was quick. :: That's only one of the two numbers.
- Yes, if the loading animation is nice. :: The user still can't do anything.
* No. It becomes useful only after three seconds. :: Measure both: the first frame, and the moment the screen is useful.
part: Why starts grow
Nobody plans a slow start. Each library says "call our `init` first", and each call looks small. Together they form a queue, and the first frame waits at its end.
Sort every step with one question: **does the first screen need it?**
- **Yes:** keep it before the first frame, and make it small. Reading the saved theme is an example.
- **Soon:** run it right after the first frame. Analytics belongs here. Crash reporting is often worth its place at the front, since it should see crashes at the start.
- **Only for one feature:** start it when that feature opens. This is **lazy loading**. A map library can wait for the map.
film: The same work, in another order
T text 2,2 60x11 time goes this way
S box 2,16 96x24 System: process and engine
p fill 6,28 22x10 ready
W box 2,44 96x48 Your start code
a fill 30,58 26x11 libraries
b fill 57,58 22x11 network
c fill 80,58 16x11 draw
~u chip 60,76 36x12 first frame
> S hot :: The user taps the icon. First, the system creates the process and loads the engine.
> S plain; W hot; a bad; b bad :: Your code sets up every library, and then it asks a server for settings. The user sees only a logo.
> c hot; u show bad "frame: late" :: Drawing is quick, but it stood last in the queue. The first frame comes at the very end.
> a hide; b hide; u hide; c 30,58 good :: Now the first screen uses saved settings, and nothing else stands before it. Drawing moves to the front.
> u 30,76 show good "first frame" :: The first frame appears much earlier.
> a 48,58 show plain; b 75,58 show plain :: Libraries and fresh settings still load, after the frame. The amount of work is the same. Only the order changed.
quiz: Your start waits 1.2 seconds for settings from the server. What is the better way?
* Use the last saved settings, and fetch new ones for next time. :: The start no longer depends on a network that may be slow or missing.
- Make the server faster. :: A bad connection would still hold up your start.
- Show a splash screen for longer. :: It hides the wait and doesn't remove it.
part: A worked example
The wallet's chart (beside this text) adds up to 2,000 ms: 250 for the process, 300 for the runtime, 700 for libraries, 600 for settings from the network, and 150 to draw.
Settings come from the saved copy now, which takes about 5 ms. Of the libraries, only crash reporting stays, at 80 ms. The rest moves behind the first frame:
``` Dart
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await initCrashReports();
  final settings = await loadSavedSettings();
  runApp(WalletApp(settings));
  WidgetsBinding.instance
      .addPostFrameCallback((_) => initTheRest());
}
```
The first line connects Dart to the engine, which plugins need. The two `await`s are all that stands before `runApp`. The last line asks Flutter to call `initTheRest` when a frame has been drawn. The function names are examples.
New sum: 250 + 300 + 80 + 5 + 150 = 785 ms. No code got faster. Most of it only moved.
part: Common mistakes
- **Moving everything to right after the frame.** Then the app appears and freezes at the first tap. Spread the work, and keep heavy parts off [[mmain|the main thread]].
- **Measuring once.** Start times vary a lot. Take ten and use the **median**, the one in the middle.
- **Measuring a debug build.** It's far slower and says little about what users feel.
- **Waiting for the network without a limit.** On a bad connection, the app never opens. A saved copy or a built-in default always opens.
ai: It adds each new library's setup to the start of the app, because every library's guide says so. Ten guides later, the start takes four seconds.
do: Measure your cold start. An emulator works for comparing before and after. For a number you can trust, use a cheap phone.
1. Build and install a release version of a Flutter app:
``` In a terminal
flutter build apk --release
adb install -r \
  build/app/outputs/flutter-apk/app-release.apk
```
If the installation fails because of a different signature, uninstall the old app first.
2. Start it cold. Replace the name with yours. `-S` ends the app first, and `-W` waits and measures:
``` In a terminal
adb shell am start -S -W \
  com.example.wallet/.MainActivity
```
3. Read the line `TotalTime`. It's the time to the first display, in milliseconds. Repeat ten times, sort the numbers and take the middle.
4. Add `await Future.delayed(const Duration(seconds: 1));` before `runApp`, build again and repeat. The time grows by most of that second. A part can overlap with work that the system does anyway. That's what every slow `await` there does.
5. Move the delay behind `runApp`. The time drops back, although the app does the same work.
q: Your start takes 2 seconds, and 1.2 of them are a network call for settings. What do you do?
a: Start with the last saved settings, and fetch new ones in the background for next time. The first launch has no saved copy, so it uses defaults that ship with the app.
That removes 1.2 of the 2 seconds. It also removes a risk: with a bad connection, the call could take 20 seconds, and with none, the app wouldn't open. A start should never depend on a network.
got: You know your app's cold start on a cheap phone as a number, and what it's made of.
ref: Android: app startup time | https://developer.android.com/topic/performance/vitals/launch-time?hl=en
ref: Apple: reducing your app's launch time | https://developer.apple.com/documentation/xcode/reducing-your-app-s-launch-time
bars: An example of a slow cold start, in milliseconds | ms
Create the process | 250 | the system's part, not yours
Load libraries and the runtime | 300 | fewer and smaller libraries help
Set up eight SDKs | 700 | analytics, crash reports, ads. Most can wait until after the first frame
Fetch settings from the network | 600 | use the saved copy and refresh later
Build and draw the first screen | 150 | the only part the user asked for

== mlist | 1 | Lists that never stutter
what: A list of 10,000 rows shows about ten. So a good list builds only the visible rows and a few more, and **reuses** them as you scroll. This is **virtualization** or recycling.
It breaks in three ways: rows that are expensive to build, rows whose height is only known after building them, and work that starts while a row scrolls into view.
Prepare the row's data **before** it's needed. A row should only place text and pictures that are ready.
know: `ListView.builder` does this and `ListView(children: …)` doesn't. A shrink-wrapped list inside another scroll view switches it off again.
part: Ten rows on screen, 10,000 in the data
The direct way to show a list is to create a view for each entry and put them all in a column. With 20 entries, that's fine. With 10,000, the app builds, measures and stores 10,000 rows before you see the first one.
But the screen has room for about ten. The other 9,990 are work for nobody. So the list turns the question around. It doesn't get rows from you. It asks you: "please give me row 57", at the moment when row 57 is about to appear.
part: Reuse
While you scroll, one row leaves at the top and a new one enters at the bottom. The old one has the same shape, so why throw it away?
Android's `RecyclerView` and Apple's `UITableView` keep the views that left in a small pool. For the next row, they take one from the pool, and you fill in new text and a new picture. This is **recycling**.
Flutter works a little differently. `ListView.builder` also builds only the visible rows and some just outside the edge. A row that moves far enough away is removed, and new ones are built fresh, because Flutter's widgets are cheap descriptions. The main idea is the same: the number of living rows depends on the **screen**, not on the data.
film: Few rows, many payments
D box 2,4 34x88 Data: 10,000
i chip 6,20 26x11 pay 1
j chip 6,34 26x11 pay 2
k chip 6,48 26x11 pay 3
l chip 6,62 26x11 pay 4
S box 50,4 46x88 Screen
a fill 54,24 38x14 shows 1
b fill 54,42 38x14 shows 2
c fill 54,60 38x14 shows 3
> S hot; i hot; j hot; k hot :: The data has 10,000 payments. The screen has room for three rows, so only three rows exist.
> S plain; a bad "leaving" :: The finger scrolls up. Row 1 is about to leave the screen.
> a hide; b 54,24; c 54,42; i plain; l hot :: It's gone, and the others move up. At the bottom, the list needs payment 4.
> a 54,60 show good "shows 4" :: A recycling list takes the row that left and fills it with payment 4. No new row was created.
> a plain; l plain; j plain; k plain; S good :: After 10,000 payments, there are still three rows. The length of the list no longer matters.
quiz: A list has 10,000 rows, and ten fit on the screen. How many does a good list build?
- All 10,000 :: That costs memory and time for rows that nobody sees.
- Exactly one, again and again :: Ten are visible at the same time.
* About ten and a few more :: Then it reuses them while you scroll.
part: The three enemies
**Expensive rows.** On a fast scroll, several rows must be built inside [[mframe|one frame]]. Formatting, parsing and searching don't belong there. Prepare them when the data arrives.
**Unknown heights.** To jump to row 5,000 or to size the scroll bar, the list must know where rows are. If each height is known only after building, it has to guess or build. If all rows are equally high, say so. In Flutter, that's `itemExtent`.
**Work that starts late.** If a picture loads only when its row appears, the user sees empty boxes, and a row that changes its size when the picture arrives makes the list jump. Reserve the space, and load a little ahead.
The same applies to the data itself. Don't fetch 10,000 payments. Fetch 50, and get the next 50 before the user reaches the end. That's **paging**.
quiz: Formatting the date takes 0.4 ms per row. Where should it happen?
- In the row, each time it appears. :: Ten rows in one fast frame make 4 ms, for the same result each time.
* Once, when the data arrives. :: The row then only places text that is ready.
- In the row, but only on 60 Hz screens. :: The work is wasted there too.
part: How the trick gets lost
A list can only skip rows if it knows how much of it is visible. Put it inside another scrolling column, and it's told: "take as much height as you like". Flutter then reports an error about unbounded height.
Many people silence it with `shrinkWrap: true`, which means "be as high as your content". To know that height, the list must lay out all its rows. The error is gone, and so is the benefit.
The fix is a single scroll area for everything. In Flutter, that's a `CustomScrollView`, whose parts are called **slivers**:
``` Dart
CustomScrollView(slivers: [
  SliverToBoxAdapter(child: BalanceCard()),
  SliverList.builder(
    itemCount: payments.length,
    itemBuilder: (_, i) => PaymentRow(payments[i]),
  ),
])
```
The balance card scrolls away with the list, and still only visible rows are built.
part: A worked example
The wallet shows 5,000 payments, each row 72 points high, on a screen 720 points high. Ten rows are visible. With a few extra at the edges, about 18 exist.
Say building and laying out one row takes 0.2 ms. The lazy list needs 18 × 0.2 = 3.6 ms, which fits in one frame. With `shrinkWrap` inside a column, it's 5,000 × 0.2 = 1,000 ms. The screen freezes for a second when it opens.
part: Common mistakes
- **Testing with 20 rows.** Both ways feel the same. Test with 5,000.
- **Showing old content in a reused row.** The row still has the last picture while the new one loads. Clear it first, and ignore a picture that arrives for an earlier payment.
- **No stable identity.** If rows keep state, such as an open menu, give each a key from its data, not from its position. Otherwise the state jumps to a neighbour when a row is inserted.
ai: It puts a list inside a scrolling column and fixes the error message by letting the list take its full height. Now all 10,000 rows are built at once.
do: Count the rows. An emulator is enough.
1. In a Flutter test app, add a global `var built = 0;` and use this as the `body` of a page:
``` Dart
ListView.builder(
  itemCount: 5000,
  itemBuilder: (_, i) {
    print('row ${++built}');
    return SizedBox(height: 72, child: Text('$i'));
  },
)
```
2. Run it and look at the terminal. The last number is around 15 to 20, depending on the screen. Those are all the rows that exist.
3. Scroll slowly. The number grows by one for each row that comes close.
4. Now break it. Wrap the list in `SingleChildScrollView(child: …)` and add `shrinkWrap: true` to it. Do a hot restart.
5. The last number is now 5000, before you've scrolled at all, and the start takes noticeably longer.
q: A row formats a date, a currency and a name each time it's built. It takes 0.4 ms. Is that a problem?
a: Yes, it can be. A fast scroll can bring in ten rows in one frame. That's 4 ms, and on a 120 Hz screen the whole frame has only 8.3 ms, with layout and drawing still to come.
The result is the same each time, so the work is wasted. Format once when the data arrives, and keep the finished text. Then the row only shows it.
got: You can look at a list and say how many rows exist right now, and prove it.
ref: Android: RecyclerView, the classic recycling list | https://developer.android.com/develop/ui/views/layout/recyclerview?hl=en
ref: Flutter: work with long lists | https://docs.flutter.dev/cookbook/lists/long-lists
sim: recycle

== mimage | 1 | Pictures and what they really cost
what: A JPEG is small only on disk. To show it, the phone unpacks it to about **4 bytes per pixel**. So a 120 KB file of 2000 × 1500 pixels becomes about 12 MB in memory, whatever size you show it at.
Three habits solve most of it: ask the server for the **size you'll show**, decode to that size, and keep a **memory cache** and a **disk cache** with limits.
Unpacking also takes time. Do it away from the main thread.
know: The `cacheWidth` setting on an image is this: decode for the space you have, not for the size of the file.
part: Small on disk, big in memory
A photo file is **compressed**. JPEG describes areas and patterns instead of single points, so a blue sky takes almost no space. That's ideal for storing and sending.
But the screen can't show a description. It needs a colour for every **pixel**, every point of the picture. So the phone unpacks the file first. This is called **decoding**, and the result is a **bitmap**.
A pixel usually takes 4 bytes: one each for red, green, blue and transparency. So the size in memory is simple:
**width × height × 4 bytes.** The file size isn't in the formula.
A 12-megapixel photo has 4000 × 3000 pixels. That's 48 MB, even if the file has only 2 MB. And if you draw it as a tiny avatar, the bitmap stays at 48 MB unless you asked for a smaller one.
film: What happens to one photo
F icon:file-text 2,6 28x36 2 MB file
D icon:cpu 36,6 28x36 Decode
M box 2,50 96x44 Memory
~b fill 6,64 88x24 48 MB bitmap
~s fill 6,64 12x24 58 KB
V chip 70,14 28x18 avatar on screen
> F hot :: A photo from a phone: 2 MB on disk, 4000 × 3000 pixels. You want to show it as a small avatar.
> F plain; D hot :: The screen needs a colour for every pixel, so the phone unpacks the file.
> D plain; b show bad; M hot :: Every pixel takes 4 bytes. The bitmap has 48 MB, whatever the size of the file was.
> V bad "48 MB avatar" :: The avatar shows only 120 × 120 pixels of detail. The rest of the memory is wasted.
> b hide; D hot "120 wide" :: Now you tell the decoder how large the picture will be on the screen.
> D plain; s show good; V good "looks the same" :: The bitmap has 58 KB. The bar is drawn too wide here, or you couldn't see it. The avatar looks the same.
quiz: A 120 KB JPEG has 2000 × 1500 pixels. How much memory does it need on screen?
- 120 KB :: That's its size on disk. To show it, the phone has to unpack it.
- About 3 MB :: That would be one byte per pixel. It takes about four.
* About 12 MB :: 3 million pixels at about 4 bytes each.
part: How many pixels do you need?
Designers work in **points** (iOS), **dp** (Android) or **logical pixels** (Flutter). A modern screen has several real pixels for each of them. That factor is the **device pixel ratio**, often 2 or 3.
So: size in the design × pixel ratio = pixels to ask for. A picture 100 points wide on a ×3 screen needs 300 pixels. Fewer look blurry, and more are wasted.
There are two places to ask:
- **At the server.** Request a small version of the picture. This saves data, time and memory. It's the best way, if the server offers sizes.
- **At the decoder.** The big file is there, but you unpack it smaller. Flutter has `cacheWidth`, Android has `inSampleSize`, and iOS can create thumbnails with ImageIO. This saves memory, not data.
quiz: A profile picture is 40 points wide, and the screen has 3 pixels per point. Which size do you ask for?
* 120 × 120 pixels :: 40 × 3. The screen can't show more than that.
- 40 × 40 pixels :: It would look blurry, because the screen has three times as many.
- The original, to be safe :: You'd pay for detail that the screen can't show.
part: Two caches, two jobs
Loading and decoding take time, so you keep results.
The **memory cache** holds finished bitmaps. It's instant and expensive. Flutter's holds up to 1,000 pictures or about 100 MB by default, and drops the one that wasn't used for the longest time. Two photos at 48 MB fill it.
The **disk cache** holds the compressed files. It's cheap and survives a restart, but each picture must be decoded again. Flutter's `Image.network` doesn't keep files on disk by itself. You need a package for that.
Both need a limit. A cache without one is a [[mmem|leak]].
Decoding itself can take many milliseconds for a big photo. Flutter does it away from your Dart code. On Android and iOS, image libraries do too, but calling `BitmapFactory` directly on the main thread blocks it.
part: A worked example
The wallet's contact list shows avatars of 48 points on a ×3 screen. Twelve are visible, and contacts used their phone photos.
- **As they are:** 12 × 48 MB = 576 MB. Many phones end the app before the list is complete.
- **Decoded to size:** 48 × 3 = 144 pixels. 144 × 144 × 4 = about 83 KB each, 1 MB for all twelve.
``` Dart
final ratio = MediaQuery.devicePixelRatioOf(context);
return Image.network(
  photoUrl,
  width: 48, height: 48, fit: BoxFit.cover,
  cacheWidth: (48 * ratio).round(),
);
```
The first line asks for the pixel ratio. `width` and `height` are the space in the layout. `cacheWidth` is the width of the bitmap, and the height follows from the shape of the photo. Setting only the first two would change nothing in memory. A photo in landscape gets fewer than 144 pixels in height, so it looks a little softer. For those, set `cacheHeight` instead.
The files still have 2 MB each, so the next step is a small version from the server.
part: Common mistakes
- **Looking at the file size.** A plain white picture of 4000 × 3000 can be a tiny file. In memory, it has 48 MB like any other.
- **Forgetting the pixel ratio.** Decoding to 48 pixels for 48 points looks blurry on a real phone.
- **Setting `cacheWidth` and `cacheHeight` without thinking.** If their proportions differ from the photo's, it gets distorted. One of the two is enough.
- **Testing with small sample pictures.** Put a real camera photo into your test data.
ai: It loads the original picture into a 48-pixel avatar. On its test data that's invisible. With a hundred contacts and phone photos, the app is closed for using too much memory.
do: Measure one photo in two sizes. An emulator is enough.
1. Copy a photo from a phone into a Flutter test app as `assets/photo.jpg`. List it under `flutter: assets:` in `pubspec.yaml`. Look up its width and height and calculate width × height × 4.
2. Show it with `Image.asset('assets/photo.jpg', width: 120)`, and add a button that calls this:
``` Dart
void report() => print(PaintingBinding
    .instance.imageCache.currentSizeBytes);
```
3. Do a hot restart, wait for the photo and press the button. You should get your calculated number, for example 48000000 for 4000 × 3000. The `width: 120` didn't help.
4. Add `cacheWidth: 360` to the image. Do a hot restart and press again. For the same photo, you get 360 × 270 × 4 = 388800.
5. Compare the two pictures on the screen. On a ×3 screen, you won't see a difference.
q: The designer wants avatars of 40 points on a screen with 3 pixels per point. What size do you ask for, and what does each cost in memory?
a: 40 points × 3 = 120, so ask for 120 × 120 pixels. That's 14,400 pixels at 4 bytes, about 58 KB.
The original photo at 4000 × 3000 has 12 million pixels, so it takes 48 MB. That's over 800 times as much, and the screen can't show any of the extra detail.
got: You can estimate a screen's picture memory in your head before you build it.
ref: Android: optimize bitmap memory | https://developer.android.com/topic/performance/graphics/manage-memory?hl=en
ref: Android: load large bitmaps | https://developer.android.com/topic/performance/graphics/load-bitmap?hl=en
sim: bitmap

== mprofile | 1 | Measure first, then fix
what: Performance work has one order: **reproduce, measure, find the cause, change one thing, measure again**. Skip a step and you're guessing.
Measure a **release-like build on a slow, real phone**. Debug builds have extra checks and lie. Emulators borrow your laptop's processor and lie as well.
Read a trace from the outside in. Find the late frame, see which thread was busy, then see what it was doing.
know: Flutter has a separate profile mode for exactly this reason. Debug mode runs code in a different way.
part: Why guessing fails
You read your code and see a loop that looks slow. You improve it for an hour. The screen still stutters.
A processor does millions of simple steps in a millisecond. What looks heavy to you may cost nothing, and a harmless line may wait for the disk. Your eyes see the code. They don't see the **time**.
A **profiler** does. It records what each thread did and when. One kind of recording is a **trace**: a timeline with one lane per thread, and a bar for each piece of work. A longer bar means more time. A bar below another was called by it.
part: A fair test
Before you record, make sure that you measure what users feel.
**The build.** A debug build has extra checks, and in Flutter the Dart code is compiled while it runs. A release build is compiled ahead of time. **Profile mode** is a release build that still lets tools look inside. On Android, native apps can do the same with a build marked as profileable. On iOS, Xcode's Profile command uses a release build by default.
**The device.** An emulator uses your computer's processor, and its graphics work differently. Use a real, cheap phone. If it's smooth there, it's smooth everywhere.
**The steps.** Write down what you do: "open the list, scroll down for five seconds". Do the same each time. Repeat it, because a phone also has other work, and it slows itself down when it gets hot.
quiz: Where do you measure whether scrolling is smooth?
- In an emulator on your laptop. :: It borrows your laptop's processor, so it looks better than the truth.
* On a slow, real phone with a release-like build. :: That's close to what people really have in their hands.
- On your own phone with a debug build. :: Debug builds do extra checks, so the numbers are wrong.
part: Reading from the outside in
A trace has thousands of bars. Don't start with the details. Ask three questions in order:
1. **When?** Find a late frame.
2. **Who?** See which thread was busy in it: the one that runs your code, or the one that draws. If neither was, they waited for something.
3. **What?** In that lane, follow the longest bar down until it splits into small pieces. That's your cause.
film: From stutter to cause
F box 2,4 96x26 1. When: the frames
a fill 6,17 18x10 8 ms
b fill 28,17 36x10 31 ms
c fill 68,17 18x10 7 ms
~T box 2,34 96x30 2. Who: threads in the late frame
~u fill 6,48 62x12 your code 26 ms
~r fill 72,48 22x12 draw 5
~W box 2,68 96x26 3. What: inside your code
~x fill 6,81 16x11 build
~y fill 24,81 42x11 sort 19 ms
> F hot :: You recorded a scroll. Each bar is a frame, and the budget is 16.7 ms.
> F plain; b bad :: The first question is when. The frame in the middle took 31 ms, so you look only at that one.
> T show hot; u show; r show :: The second question is who. You open the frame and see two threads.
> T plain; r good; u bad :: Drawing took 5 ms. That's fine. Your own code took 26 ms, so making shadows simpler wouldn't help.
> W show hot; x show; y show bad :: The third question is what. The longest bar inside your code is a sort, with 19 ms.
> W plain; y good "sorted earlier"; b 28,17 18x10 good "12 ms"; u good "your code 7 ms" :: You sort once, before scrolling. Record again: the frame takes 12 ms. That's the proof.
part: How much can a fix bring?
Before you change anything, calculate the best case. If a part takes 1 ms of a 30 ms frame, then even removing it completely leaves 29 ms. If a part takes 19 ms, making it twice as fast saves 9.5.
This is known as **Amdahl's law**: the gain is limited by the share that the part had at the start. So take the largest bar in the late frame.
Then change **one thing** and measure again. With three changes at once, you don't know which one helped, and one may have made it worse.
quiz: A function takes 1 ms of a 30 ms frame. You make it three times faster. What changes?
- The frame takes 10 ms. :: Only that function got faster, not the other 29 ms.
- The frame makes its beat again. :: It still needs more than 29 ms.
* Almost nothing. :: You save about 0.7 ms. Look for the biggest part of the frame first.
part: A worked example
People say that the wallet's payment list "hangs". You write down the steps, take a cheap phone and record in profile mode. Of 300 frames, 24 are late.
Your guess is the shadows on the cards. The trace says something else: drawing takes 5 ms, and your code takes 26. To see inside, you name your own sections:
``` Dart
import 'dart:developer';

final sorted = Timeline.timeSync(
    'sort payments', () => sortByDate(payments));
```
`timeSync` runs the function and puts a bar with that name into the trace. In the next recording, you see "sort payments" with 19 ms in each late frame. The list was sorted again on every rebuild.
You sort once, when the data arrives. Now 2 of 300 frames are late. You put both numbers and both traces into the description of the change. Whoever reviews it doesn't have to believe you.
part: Common mistakes
- **Measuring in debug mode.** You'll find slow things that aren't slow in the real app.
- **Recording for a minute.** Nobody can read that. Record the few seconds that contain the problem.
- **Comparing single runs.** Two recordings of the same code differ. Repeat each one several times before you believe a small gain.
- **Stopping after the fix.** Without a second measurement, you have only a guess that feels good.
ai: Asked about a slow screen, it lists ten well-known tips. One of them may be your problem. A trace tells you which, in two minutes.
do: Find a fault that you planted yourself. Profile mode needs a real phone, or the desktop version of your app.
1. In a Flutter test app with a long `ListView.builder`, put this at the start of the `itemBuilder`. It needs `import 'dart:developer';`:
``` Dart
Timeline.timeSync('my slow part', () {
  final w = Stopwatch()..start();
  while (w.elapsedMilliseconds < 20) {}
});
```
2. Run `flutter run --profile` with a phone connected, or `flutter run --profile -d macos` (or `windows`, `linux`).
3. Open the DevTools link from the terminal, and go to **Performance**. Scroll the list for a few seconds.
4. **When:** in the frame chart, click a frame that is marked as slow.
5. **Who:** compare its UI time with its raster time. The UI part is the long one.
6. **What:** open the timeline events and search for `my slow part`. Its bar takes about 20 ms.
7. Remove the block and record again. Keep a picture of both charts. That pair is what a finished fix looks like.
q: You make a function three times faster, and the screen isn't any smoother. What happened?
a: It wasn't what the frame was waiting for. If it took 1 ms of a 30 ms frame, making it three times faster saves about 0.7 ms, and the frame still misses its beat.
The gain is limited by the share that the function had at the start. Open a late frame, find its largest part and fix that one.
got: You never start with a fix. You start with a trace, and you can show the same trace afterwards.
ref: Flutter: performance profiling | https://docs.flutter.dev/perf/ui-performance
ref: Perfetto: reading system traces | https://perfetto.dev/docs/
decide: The screen stutters. Where do you look?
@1 Do you have a trace from a real, slow phone in a release-like build?
No -> =Get that first. Everything before it is guessing.
Yes -> 2
@2 In the late frame, which thread is busy?
The main or UI thread -> 3
The render, raster or GPU part -> =Too much to draw: large shadows, blurs, clipping, transparent layers or huge pictures. Remove them one by one and measure.
None, they're all waiting -> =Something holds a lock, or waits for a file, the network or another process on the main thread. Find what it waits for.
@3 What is it doing?
Building or laying out the screen -> =Too much is rebuilt, or the layout is measured many times. Rebuild less, and give things fixed sizes where you can.
Your own code, such as parsing or sorting -> =Move it off the thread, or do it earlier and keep the result.
Collecting garbage, again and again -> =You create many short-lived objects per frame. Look for work inside build or scroll callbacks.

== mlayout | 0 | Layout: who decides the size?
what: Every toolkit has to answer one question: how big is this, and where does it go? The parent offers **limits** (at least this, at most that). The child picks a **size** inside them. The parent then **places** it.
Most layout bugs are a broken conversation. A child wants to be as big as possible, and a parent says "as big as you like". Nobody gives a number.
Layout is cheap when each part is measured **once**. Asking a child "how big would you like to be?" before the real pass can double the work at each level of nesting.
know: "Constraints go down, sizes go up, parent sets position." You may know the sentence. The same idea sits under Compose and, in another form, under SwiftUI.
part: Why sizes can't be fixed
A screen can be narrow or wide. The user can choose larger text, and a German label is longer than an English one. So you can't write down the size of every element. Something has to work it out on the phone, each time these things change.
That's hard because sizes depend on each other. The text's height depends on its width. Its width depends on the row it's in, and the row's width depends on the screen. **Layout** is the step that settles all of this before anything is drawn.
part: One conversation, repeated
Your screen is a tree: a page contains a column, the column contains rows, a row contains a picture and text. Layout walks through this tree.
1. The parent gives the child its limits, also called **constraints**: a smallest and a largest width, and the same for height.
2. The child has the same conversation with its own children.
3. Now it knows enough to choose its size, and it reports that size to the parent.
4. The parent decides the position.
Two things follow. A child can't be any size it wants, only one inside its limits. And it doesn't know where it is on the screen, because the parent decides that afterwards.
If the smallest and the largest limit are equal, the child has no choice. Those limits are **tight**. That's why a box of 100 can fill the whole screen: its parent allowed nothing else.
part: When there's no upper limit
Some parents set no largest height. A scrolling page does this, because its content may be longer than the screen. A column in Flutter does it too for its ordinary children: it first asks each one how tall it is.
For a text that's fine. But some elements want **all the space there is**, such as a scrolling list. "All" of "no limit" isn't a number, so layout stops with an error.
film: A list with no limit
s chip 2,28 24x18 Screen
c chip 38,28 24x18 Column
l chip 74,28 24x18 List
~m chip 20,8 24x11 max 800
~h fill 74,52 24x10
> s hot; m show hot :: The screen speaks to the column first: you may be at most 800 high.
> s plain; c hot; m 56,8 bad "no limit" :: The column asks the list how tall it wants to be. It sets no upper limit.
> c plain; l hot; h show 24x46 bad "endless" :: A list takes all the height it's offered. With no limit, there's no end and no number.
> l bad "error" :: Layout needs a number and doesn't get one. Flutter reports an unbounded height.
> l plain "List"; c good; m good "max 700"; h 24x28 good "700" :: With Expanded, the column first subtracts the 100 that other children use. It gives the list the rest, and the list has a number.
part: Measure once
One walk through the tree is cheap, even for a big screen. It gets expensive when a parent measures a child twice: once to ask, and once for real. If its child does the same, the inner part is measured four times. Three levels make eight, and five levels make 32.
- **Flutter** walks once. The exceptions are widgets that ask for a preferred size first, such as `IntrinsicHeight`. The documentation warns about their cost in deep trees.
- **Compose** doesn't let you measure a child twice in one pass. It has a separate question for preferred sizes.
- **Android's older views** may measure twice, for example a `LinearLayout` with weights.
- **SwiftUI** has the parent **propose** a size. The child answers with its own, and may even ignore the proposal.
part: A worked example
A row in a wallet shows a picture and a name. The screen is 400 wide, with a padding of 16 on each side. So the row may be 400 - 32 = 368 wide.
``` Dart
Row(children: [
  const CircleAvatar(radius: 24),
  const SizedBox(width: 12),
  Text(name),
])
```
The row asks its ordinary children for their size without a width limit. The picture takes 48 and the gap takes 12. A long name on one line takes 340. Together that's 400, but only 368 fit. Flutter reports an overflow of 32 pixels.
The fix is `Expanded(child: Text(name))`. The row now measures the picture and the gap first, and gives the text exactly the rest: 368 - 60 = 308. The text has a limit, so it breaks into two lines.
part: Common mistakes
- **Wrapping things until the error goes away.** The next long name breaks it again. Find the parent that gave no limit.
- **Setting a fixed height around text.** It's cut off for people who use large letters. Give a smallest height and let it grow.
- **Building a long list with `shrinkWrap: true` in a scrolling page.** The list has to measure all its rows to know its height. Use one scrolling view with slivers, the scrolling parts that share it.
ai: It fixes an overflow by wrapping things in more boxes until the message goes away. Ask it which parent gave which limit to which child.
do: Break a layout and repair it. DartPad (dartpad.dev) in a browser is enough.
1. Run this program:
``` Dart
import 'package:flutter/material.dart';

void main() => runApp(MaterialApp(
  home: Scaffold(
    body: Column(children: [
      const Text('Payments'),
      ListView(children: const [Text('Coffee')]),
    ]),
  ),
));
```
2. Read the error. It says that the vertical viewport, the list's window, was given unbounded height.
3. Draw the chain: screen, column, list. Write the limits next to each arrow. The arrow from column to list has no number.
4. Put the list into `Expanded(child: ...)` and run it again. Now "Coffee" appears.
q: Why does a list inside a column complain about unlimited height?
a: The column asks its child how tall it wants to be, with no upper limit. A list wants all the height it can get. "Everything" isn't a number, so there's no answer. `Expanded` turns the leftover space into a number.
got: You can predict the size of a nested element without running the app.
ref: Flutter: understanding constraints | https://docs.flutter.dev/ui/layout/constraints
ref: Android: the phases of a Compose frame | https://developer.android.com/develop/ui/compose/phases?hl=en
sim: constraints

== manim | 0 | Animation and touch
what: Animation explains what just happened: where a thing came from and where it went. If it explains nothing, leave it out.
Good motion follows three rules. It **starts at once**, because a finger notices even a short delay. It can be **interrupted**: grab a sheet halfway and it follows your finger. And it changes only **cheap things**: position, scale and opacity, not layout.
A finger expects physics. When you let go, speed should carry on, so springs feel better than fixed times.
know: You've used a controller with a duration and a curve. For anything a finger can drag, start from its speed instead.
part: What motion is for
A screen that changes in one jump leaves a question: where did my card go? The eye has to search. If the card shrinks into the list, the question never comes up. That's the job of motion: it connects **before** and **after**.
So every animation needs a sentence such as "this shows that the payment went into the history". If you can't say it, the animation only makes people wait.
part: An animation is many still pictures
Nothing really moves. On each frame, your code computes a new value and the screen shows a slightly different picture. At 60 frames per second, there are about 16.7 ms for each one.
What you change decides what a frame costs:
- **Position, scale, opacity:** often the system can reuse the finished picture of the element and only place it differently.
- **Colour:** the element is drawn again.
- **Width or height:** its neighbours may have to move. That's layout, then drawing, on every frame.
To make a card grow, it's often enough to scale it, or to move it in from outside. It looks nearly the same and costs far less.
part: Curve or spring?
A **curve** animation has a start, an end and a fixed time. It's good when nobody touches it, such as a message that fades in.
A finger brings something else: **speed**. Imagine that you throw a sheet upwards. A curve doesn't know your speed. It starts with its own, so the sheet jerks at the moment you let go.
A **spring** has no fixed time. It needs a position, a target and a starting speed. It computes the rest like a real spring that pulls towards the target. If you give it the finger's speed, there's no break between dragging and flying.
That also makes it easy to interrupt. At any moment the sheet has a position and a speed, so the next movement can start from exactly there.
film: Throw it, catch it
P box 2,4 46x92 Screen
s chip 7,74 36x18 sheet
~f chip 54,78 30x11 finger
v chip 54,18 42x18 speed 0
> f show hot :: A sheet rests at the bottom. A finger touches it.
> s 7,54; f 54,58; v hot "speed 900 up" :: While the finger drags, the sheet follows it exactly. No animation runs. The app only measures the speed.
> f hide; s 7,40 hot; v "spring starts at 900" :: The finger lets go. A spring takes over with the same speed, so there's no jerk.
> f 54,44 show hot "finger again"; s plain; v plain "speed 0" :: Halfway up, the finger catches it. The spring stops at once, and the sheet stays where it is.
> f hide; s 7,74 good; v good "spring starts at -1200" :: Now it's thrown down. A new spring starts from this place with this speed. Position and speed are all it needs.
part: Some people can't bear motion
Large movement on a screen can make people dizzy or sick. Both systems have a setting for it: "Reduce Motion" on iOS and "Remove animations" on Android. In Flutter, read `MediaQuery.disableAnimationsOf(context)`. For iOS, also check `WidgetsBinding.instance.accessibilityFeatures.reduceMotion`.
Then replace slides, zooms and parallax (layers that move at different speeds) with a short fade or no animation. The information must still arrive.
part: A worked example
A payment sheet is 400 high. Its position runs from 0 (closed) to 1 (open). The user lets go at 0.4, moving up at 800 pixels per second.
1. **Same units:** 800 / 400 = 2 sheet heights per second.
2. **Where would it go?** Look a fifth of a second ahead: 0.4 + 2 × 0.2 = 0.8.
3. **Choose the target:** 0.8 is above one half, so it opens. Without the speed, 0.4 would have closed it, against the user's wish.
4. **Start the spring** at 0.4 with speed 2 and target 1.
The fifth of a second and the half are choices.
part: Common mistakes
- **Blocking touches until the animation ends.** People tap faster than your animation. Accept input at once.
- **Restarting from the beginning after an interruption.** The sheet jumps. Start from the current position.
- **Animating the height of something in a list.** All rows below move on every frame. Move or fade it where you can.
- **Judging it in a debug build.** Debug is slower than the real app. Use a profile build on a slow phone.
ai: It animates height and width, because that's the obvious way to say it. That can run layout for a large part of the screen on every frame. Ask it: "What happens if I grab this halfway?"
do: Build a sheet that you can throw and catch. DartPad (dartpad.dev) is enough. Put the three blocks one after the other in one file.
1. The frame. The controller holds the position:
``` Dart, part 1
import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';
void main() => runApp(const MaterialApp(home: Sheet()));
class Sheet extends StatefulWidget {
  const Sheet({super.key});
  @override
  State<Sheet> createState() => SheetState();
}
class SheetState extends State<Sheet>
    with SingleTickerProviderStateMixin {
  late final c = AnimationController.unbounded(
      vsync: this, value: 0.2);
```
2. Letting go. These are the steps of the worked example:
``` Dart, part 2
  final spring = SpringDescription.withDampingRatio(
      mass: 1, stiffness: 300, ratio: 1);
  void end(DragEndDetails d) {
    final v = -d.velocity.pixelsPerSecond.dy / 400;
    final to = c.value + v * 0.2 > 0.5 ? 1.0 : 0.2;
    c.animateWith(SpringSimulation(spring, c.value, to, v));
  }
```
3. Touching and dragging:
``` Dart, part 3
  @override
  Widget build(BuildContext context) => GestureDetector(
    onVerticalDragDown: (_) => c.stop(),
    onVerticalDragUpdate: (d) => c.value -= d.delta.dy / 400,
    onVerticalDragEnd: end,
    child: AnimatedBuilder(
      animation: c,
      child: Container(color: Colors.teal),
      builder: (_, child) => Transform.translate(
        offset: Offset(0, 400 - 400 * c.value), child: child),
    ),
  );
}
```
4. Throw the sheet and catch it in the air. Then replace `v` in the last line of part 2 with `0` and throw again. You'll feel the break when you let go.
q: Someone has "reduce motion" turned on. Do you remove all animation?
a: Remove movement: slides, zooms and parallax. A short fade can stay, so the change is still visible. For some people motion causes real nausea, so check the setting everywhere.
got: You can explain why an animation exists, and it survives being interrupted.
ref: Apple: design guidelines on motion | https://developer.apple.com/design/human-interface-guidelines/motion
ref: Flutter: animate with a physics simulation | https://docs.flutter.dev/cookbook/animation/physics-simulation
bars: Animating one card in a full screen: work per frame in an example trace | ms
Opacity or position | 1 | the picture of the card exists already and is only moved
Colour | 3 | the card is drawn again
Height | 11 | the whole screen is laid out and drawn again, on every frame

== mgpu | 0 | What the GPU does with your screen
what: Your code describes a scene. The **GPU** turns it into pixels, and its cost is roughly the number of pixels touched times how often.
**Overdraw** is painting the same pixel several times: a background, a card on it, a picture on that. Some is normal. Six layers on every pixel isn't.
A few effects are expensive because they often need a second picture first: **blur**, some soft **shadows**, clipping to odd shapes, and opacity on a whole group.
A **shader** is a small program that runs on the GPU, often for each pixel. If it's compiled when it's first needed, that first animation can stutter.
know: A frosted-glass header over a scrolling list is a blur of everything beneath it, on every frame.
part: Two workers, one frame
Your phone has two kinds of processor. The **CPU** runs your code: a few fast workers for any kind of task. The **GPU** has many small workers that all do the same simple thing at once. That's ideal for filling millions of pixels.
A frame passes through both. First your main thread builds a list of drawing commands: a card here, text there. Then a second thread hands this list to the GPU, and the GPU fills the pixels. In Flutter, the first is the **UI thread** and the second is the **raster thread**.
Both have to finish in time. If either one is late, the user sees the old picture once more.
part: Every layer costs
The GPU usually paints from back to front, like a painter. A white page, a grey area, a white card and a photo are four layers of paint on the same spot. You see only the last one, but all four were work.
A pixel that's painted twice was **overdrawn** once. The usual fix is to remove backgrounds that nobody can see. Transparent things need more care: the GPU has to read what's below and mix the two.
part: Why blur is special
Most things are simply painted on top. A blur can't work like that. Each blurred pixel is a mix of its **neighbours**, so the picture below must be finished first. The GPU has to stop, keep that picture, read from it and then go on.
This extra picture is called an **offscreen buffer**. Opacity on a group often needs one as well: the group is painted as a whole first, and then made transparent.
film: What a glass header costs
S box 2,4 44x92 Screen
r chip 6,18 36x18 list row
l chip 6,42 36x48 more rows
~O box 54,4 44x46 Extra picture
~c chip 58,24 36x18 copy of row
G icon:zap 64,58 24x34 GPU
> G hot; r hot; l hot :: The GPU paints the list. Each pixel is touched about once.
> r plain; l plain; O show; c show hot :: The header should look like frosted glass. For that, the GPU needs what's behind it, so it keeps a copy first.
> c bad "read and mix" :: For every pixel of the header, it reads many neighbours and mixes them. This is the expensive part.
> c hide; r good "glass header" :: The blurred result goes back onto the screen. One still picture, no problem.
> l hot "list moved"; r plain "old blur"; O bad; c show bad "all again" :: Then a finger scrolls the list. The background has changed, so everything is done again, on every frame.
part: The first-time stutter
A shader is made for one type of GPU, so it has to be compiled for it. If that happens in the middle of the first animation, the frame is late, and the second time it's smooth. Flutter's newer engine, **Impeller**, ships its shaders already compiled for this reason. If an effect stutters only the first time, think of work that is done once: shaders, or pictures being decoded.
part: A worked example
A phone has 1080 × 2400 pixels, about 2.6 million. At 60 frames per second:
- **One layer:** 2.6 × 60 = about 156 million pixels per second.
- **Six layers:** about 930 million. At 120 frames per second, it's twice that.
Now a wallet's home screen stutters while scrolling. The trace shows 3 ms on the UI thread and 22 ms on the raster thread. The budget is 16.7 ms.
The UI thread is fast, so rebuilding fewer widgets won't help. The screen has a blurred header and three backgrounds. The team replaces the blur with a nearly solid colour and removes two backgrounds. The raster thread now needs 9 ms. These are example numbers, but the way of thinking is always the same: **find out who's late, then help that one**.
part: Common mistakes
- **Optimising your code when the GPU is late.** The numbers don't move. Look at both threads first.
- **Opacity around a large group.** It can force an extra picture. For a plain colour, use a transparent colour instead.
- **Blur over moving content.** A still background is much cheaper. Blur the picture once and store it, or use a solid colour.
- **Testing on your new phone only.** Its GPU hides the problem. Try the cheapest phone that your users have.
ai: It copies a design with three blurs and a group opacity exactly. It looks right in a screenshot, which is all it can check. Ask it: "Which of these need an extra picture on each frame?"
do: See overdraw, then see who's late. You need an Android phone or emulator.
1. Turn on the overdraw colours, then close an app completely and open it again:
``` In a terminal
adb shell setprop debug.hwui.overdraw show
```
2. No tint means painted once. Blue is one extra layer, green two, pink three and red four or more. Open the system settings and a shop app, and compare. Flutter paints its own surface, so this view doesn't show its layers.
3. Turn it off:
``` In a terminal
adb shell setprop debug.hwui.overdraw false
```
4. For a Flutter app, connect a real phone and run `flutter run --profile`. Press `P` in the terminal. Two graphs appear: raster above, UI below.
5. Scroll your heaviest screen. Red bars in the upper graph mean too much painting. In the lower one, they mean too much code. Remove one effect and look again.
q: The main thread takes 3 ms and frames are still late. What's going on?
a: The GPU side is late. The description was finished quickly, but it asks for too many pixels or too many extra pictures. Rebuilding less won't help. Drawing less will.
got: You can tell from a trace whether the CPU or the GPU is late, and you fix the right one.
ref: Android: reduce overdraw | https://developer.android.com/topic/performance/rendering/overdraw?hl=en
ref: Android: hardware acceleration | https://developer.android.com/develop/ui/views/graphics/hardware-accel?hl=en
ref: Flutter: performance profiling | https://docs.flutter.dev/perf/ui-performance
ref: Flutter: Impeller | https://docs.flutter.dev/perf/impeller
arch: M Main_thread cpu 0,0; L Drawing_list clipboard-list 1,0; R Render_thread server-cog 2,0; G GPU zap 2,1; B Finished_picture monitor 1,1; S Screen smartphone 0,1
M>L "a card here, text there" :: The main thread records what to draw. It doesn't draw pixels.
L>R hand over the list :: From here the main thread is free for the next touch.
R>G turn it into GPU commands :: Pictures are uploaded to the GPU, if they aren't there yet.
G>G fill the pixels :: Every layer costs. Blur first needs a picture of what's below it.
G>B one finished frame :: It waits here for the next beat of the screen.
B>S shown at the beat :: If it isn't ready in time, the old picture stays.

== msize | 0 | App size
what: Every megabyte costs you people: on slow networks, on full phones, on paid data. The usual order of weight is **native libraries**, then **pictures and fonts**, then **code**.
There are two sizes: what's **downloaded** and what it takes up **after installing**. People with full phones look at the second one when they decide what to delete.
Cut in this order: send only what this phone needs, drop unused libraries, compress pictures, shrink code. Then guard it with a **budget** in the build.
know: A release of your app has an analysis tool that shows its parts as a map of rectangles. Most people have never opened it.
part: Who pays for your megabytes
You install your app over office Wi-Fi on a phone with plenty of space. Many users don't. A large download on a mobile network takes long and may cost them money. Some give up before the first screen.
Updates count too. The stores try to send only what changed, but a heavy app still means heavier updates.
part: Where the weight comes from
- **Native libraries** are finished machine code, made for one type of processor. Flutter's engine is one, and maps, video and scanners often bring more. If a package supports three processor types, it carries three copies.
- **Pictures, video and fonts** are mostly compressed already, so packing them again saves little. The original must be smaller.
- **Code** is yours and that of all your libraries. The shrinker removes what nobody calls. There's more on that in [[mbuild|from source to installed app]].
part: Download size and installed size
The download is compressed. On the phone, parts are unpacked, and the system may add compiled code to make the app faster. Then your app stores its own files: a database, cached pictures. So the installed size is normally larger, and it **grows with use**.
That gives you two separate jobs. Build a small package, and clean up after yourself while the app runs. Set a limit for every cache, and delete the oldest files first.
part: Send only what this phone needs
One phone needs one processor type and one screen density. Yet a file that runs on **all** phones must contain everything. The solution is to let the store do the splitting.
- **Android:** upload an **app bundle**. Play builds a fitting package for each phone. Without a store, you can build one file per processor type.
- **iOS:** the App Store does it by itself. Apple calls it **app thinning**.
Large things that few people use can also come **later**, from your server, at the moment they're needed.
film: One upload, a fitting download
B box 2,4 44x92 Your upload
a chip 6,18 36x11 arm64 9
b chip 6,33 36x11 arm32 9
x chip 6,48 36x11 x86 9
i chip 6,63 36x11 images 16
d chip 6,78 36x11 code 11
P box 54,4 44x92 One phone
~g chip 58,63 36x11 images 6
> B hot :: You upload everything for every phone: libraries for three processor types, images for all screens, and code. The numbers are megabytes.
> B plain; P hot :: A phone asks for the app. Its processor is an arm64, and it has one screen density.
> a 58,18 good; b dim; x dim :: It gets one copy of the libraries. The other two would never run on it.
> i dim; g show good :: It gets the images for its own density only.
> d 58,78 good :: Every phone needs the code. That makes 26 MB instead of 54, and you didn't delete anything.
part: Guard it with a budget
Size grows in small steps. Nobody notices 200 KB, and nobody decides on it. After 50 releases, it's 10 MB.
So write down a number, your **budget**, and let a machine check it on every change. When the build fails, someone has to choose: make it smaller, or raise the number and say why. Growth becomes a **decision**.
part: A worked example
A wallet's package holds 60 MB: 27 MB of native libraries, 16 MB of pictures and video, 11 MB of code and 6 MB of fonts.
1. **Split by processor.** The libraries are three copies of 9 MB. One remains: 60 - 18 = 42 MB.
2. **Look at the pictures.** One welcome video weighs 11 MB. It's now loaded from the server when someone plays it: 31 MB.
3. **Look at the fonts.** Two of twelve weights are used. Ten go, which saves 5 MB: 26 MB.
4. **Look at the libraries' code.** A 2 MB package was there for one date function. Ten lines replace it: 24 MB.
The team sets the budget to 25 MB. The two biggest wins needed no change to the app's features.
part: Common mistakes
- **Measuring the debug build.** It contains tools for you and is much larger. Measure a release.
- **Quoting the file for all processors.** Users never download that one from the store. Measure one processor type, or read the store's own report.
- **Expecting the store to split Flutter's pictures.** The files listed as assets in `pubspec.yaml` go to every phone, in all their densities. Compress them yourself.
- **Forgetting the cache.** A 24 MB app with 900 MB of saved pictures is still the first to be deleted.
ai: It adds a 6 MB library for one function that you could write in ten lines. It doesn't know your size, because nobody told it there was a limit. Give it your budget, and ask what a new package adds.
do: Measure a Flutter app and set a budget. You need no phone.
1. Build one processor type with the size report:
``` In the project folder
flutter build apk --analyze-size \
  --target-platform android-arm64
```
2. A table appears in the terminal, largest parts first. It also names a JSON file, which you can open in the app size tool of Flutter's DevTools to see the map of rectangles.
3. Find the three largest things you can explain and one you can't. Search for that one in `pubspec.yaml`, and remove or replace it if you can.
4. Save this as `check_size.sh` and set the number a little above your size:
``` Shell script
flutter build apk --release --split-per-abi || exit 1
dir=build/app/outputs/flutter-apk
size=$(wc -c < $dir/app-arm64-v8a-release.apk)
if [ $size -gt 25000000 ]; then
  echo "Over budget: $size bytes"
  exit 1
fi
```
5. Run `bash check_size.sh`. Then set the number too low and run it again. It must fail. `exit 1` is what makes a build pipeline stop.
q: Your app grows by 200 KB with each release. Nobody notices. How do you stop it?
a: Measure size on every change in the pipeline and fail the build above a budget. A person then has to raise the budget on purpose, with a reason. That works because it turns a slow drift into a visible decision.
got: You know your download size and installed size, and what each large part is for.
ref: Android: reduce your app size | https://developer.android.com/topic/performance/reduce-apk-size?hl=en
ref: Android: app bundles | https://developer.android.com/guide/app-bundle?hl=en
ref: Flutter: measuring your app's size | https://docs.flutter.dev/perf/app-size
bars: Where 60 MB goes in an example app | MB
Native libraries | 27 | one copy for each processor type, if you don't split them
Pictures and video | 16 | often one forgotten onboarding film
Compiled code | 11 | yours and your libraries' together
Fonts | 6 | whole families shipped for two weights
