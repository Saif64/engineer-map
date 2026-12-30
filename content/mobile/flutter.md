== ftree | 2 | Three trees
what: What you write is a tree of **widgets**: cheap descriptions that never change. "A red box with this text." Flutter throws them away and makes new ones all the time.
Behind it lives a tree of **elements**. An element is a widget's place in the running app. It holds the **state**, and it stays while widgets come and go.
The third tree has **render objects**. They know sizes and positions, and they paint. They're expensive, so Flutter keeps them and changes only what's different.
know: "Everything is a widget" is true for what you type. What's on the screen is the other two trees.
part: Why one tree isn't enough
You want to describe a screen in the simplest way: "given this data, it looks like this". When the data changes, you describe the whole thing again. That's easy to think about, because you never write "find the third row and make it red".
But a screen also has things that must **not** start again: a half-typed text, a scroll position, a running animation. And measuring and painting everything from zero is slow.
So Flutter splits the job. One tree is cheap and thrown away. One remembers. One does the heavy work.
part: Widgets describe, elements remember
A **widget** is a small object with settings, such as a text and a colour. All its fields are final, so it can't change. That costs little, because a widget holds no pixels and no position on the screen.
When a widget is first used at some place in the tree, Flutter creates an **element** for that place. The element points to its current widget. For a `StatefulWidget`, it also holds the `State` object, with your variables in it.
You use elements every day: the `BuildContext` in your build method **is** the element. That's why `Theme.of(context)` works. It starts at that place and looks upwards.
quiz: Flutter makes new widgets all the time. What holds on to your state?
- The widget :: It's only a description. Its fields are final, and it gets thrown away.
* The element :: It keeps its place in the running app and holds the `State` object.
- The render object :: It knows sizes, positions and how to paint, but not your variables.
part: Render objects do the heavy work
Some widgets, such as `Padding` or the one inside `Text`, also create a **render object**. It knows its size, its position and how to paint itself.
Many widgets have none. A `StatelessWidget` of yours only combines others, so it has an element but no render object. The render tree is therefore much smaller than the widget tree.
When the padding changes from 8 to 12, Flutter doesn't build a new render object. It sets one number on the old one, which then asks for a new layout.
part: The one question Flutter asks
After a rebuild, an element holds its old widget and gets a new one. It asks: **do they have the same type and the same key?**
- **Yes:** the element stays, with its state. Only its description is replaced.
- **No:** the element is removed, its state is destroyed, and a new one starts from zero.
A **key** is a name tag that you give to a widget. Without one, both keys are empty, so they count as equal. Then only the position and the type decide.
In a list of children, that goes wrong when rows of the same type change places. The pictures show why.
film: The tick that stays behind
W box 2,4 40x92 Widgets
E box 58,4 40x92 Elements
a chip 6,24 32x18 Rent
b chip 6,60 32x18 Food
x chip 62,24 32x18 place 1: ticked
y chip 62,60 32x18 place 2: empty
> x good :: You ticked Rent. The tick is stored in the element at place 1, not in the widget.
> a 6,60 hot; b 6,24 hot :: You swap the rows. The new widgets come in a new order: Food first.
> a plain; b plain; x hot; y hot :: Flutter compares place by place. Same type, no keys, so both elements stay where they are.
> x bad; b bad; y plain :: Now the tick stands beside Food. Nobody ticked Food.
> a good "Rent, key R"; b plain "Food, key F"; x 62,60 good "key R: ticked"; y 62,24 "key F: empty" :: With keys, Flutter finds the element with the same name tag and moves it. The tick follows Rent.
quiz: Two rows of the same type swap places, and they have no keys. What does Flutter do?
- It moves each row together with its state. :: For that it needs a key made from the row's data.
- It destroys both rows and starts from zero. :: The type is the same and both keys are empty, so both elements stay.
* It leaves both states where they were. :: Only the descriptions are swapped. So each state now sits in the wrong row.
part: A worked example
A wallet screen shows a balance above a list of payments. The balance changes from 500 to 450, and you call `setState` in the balance widget.
1. Its build method makes a new `Text('450')`. The old `Text('500')` becomes garbage.
2. The element compares: `Text` and `Text`, no keys. It stays.
3. The render object behind it gets the new text. It measures and paints again.
4. The list has its own elements, and nobody marked them. Flutter doesn't touch them.
Now you wrap the balance in a `Padding` only while loading. At that place, the type switches between `Padding` and `Balance`. The answer is "no", and all state below is lost. Keep the `Padding` and change its value instead.
part: Common mistakes
- **Using the index as a key.** After a swap, place 1 still has key 1, so nothing is gained. Use something that belongs to the data, such as the payment's id.
- **Making a new `UniqueKey()` in build.** It never equals the old one, so the state is destroyed on every rebuild. Text fields lose their text.
- **Copying a widget's value into the state once.** `initState` runs only when the element is new. When the parent sends a new value, the copy is old. Read `widget.value` directly.
ai: It moves a widget into a helper method "for performance". That changes nothing. A separate widget gets its own element, and that's what can be skipped.
do: See the tick stay behind. Paste the three blocks into one file on dartpad.dev, or into `main.dart` of an empty app.
1. A row that remembers its own tick:
``` Dart
import 'package:flutter/material.dart';
class Tick extends StatefulWidget {
  const Tick(this.name, {super.key});
  final String name;
  @override
  State<Tick> createState() => _TickState();
}
class _TickState extends State<Tick> {
  bool on = false;
  @override
  Widget build(BuildContext context) => CheckboxListTile(
      title: Text(widget.name), value: on,
      onChanged: (v) => setState(() => on = v!));
}
```
2. A screen with two rows and a swap button:
``` Dart
class Demo extends StatefulWidget {
  const Demo({super.key});
  @override
  State<Demo> createState() => _DemoState();
}
class _DemoState extends State<Demo> {
  var names = ['Rent', 'Food'];
  void swap() =>
      setState(() => names = names.reversed.toList());
  @override
  Widget build(BuildContext context) => Scaffold(
      body: Column(children: [for (final n in names) Tick(n)]),
      floatingActionButton: FloatingActionButton(onPressed: swap));
}
```
3. The start:
``` Dart
void main() => runApp(const MaterialApp(home: Demo()));
```
4. Tick Rent and press the button. The names swap, and the tick stays in the first row.
5. Change `Tick(n)` to `Tick(n, key: ValueKey(n))`, restart and repeat. Now the tick moves with Rent, because the element does.
q: You swap two rows in a list, and the ticked checkbox stays in the first position. Why?
a: The state lives in the element, and without keys, elements are matched by position and type. Flutter saw two rows of the same type in the same places, so it kept both elements and only replaced their descriptions. A **key** made from the row's data tells Flutter which element belongs to which row, so it moves the element together with its state.
got: You can say what survives a rebuild, and where it's kept.
ref: Flutter: from widget to element to render object | https://docs.flutter.dev/resources/architectural-overview
ref: Flutter: inside Flutter | https://docs.flutter.dev/resources/inside-flutter
sim: keys

== fpipe | 2 | From setState to pixels
what: `setState` doesn't draw anything. It marks an element as **dirty** and asks for a frame. At the next beat of the screen, a pipeline runs:
- **Build:** make new widgets for the dirty parts and compare them with the old ones.
- **Layout:** limits go down, sizes come up.
- **Paint:** write down a list of drawing commands.
- **Raster:** the engine turns that list into pixels on the GPU, on another thread.
Each phase can be skipped for the parts that didn't change. Fast apps don't do the work faster. They do less of it.
know: Ten `setState` calls in one function make one frame. They only mark things dirty.
part: Why nothing is drawn at once
Suppose each change drew the screen immediately. A function that changes the name, the balance and the list would draw three times, and the person would see at most the last picture. The first two were wasted.
The screen also has its own rhythm. At 60 pictures per second, it takes a new one every 16.7 ms. At 120, every 8.3 ms. Drawing more often than that helps nobody.
So Flutter separates "something changed" from "make a picture". The first is a note. The second happens once per beat.
part: What setState really does
`setState` runs your function, marks the element as **dirty** and asks the system for a signal at the next beat of the screen. Then it returns. Your next line runs before anything was built.
Call it ten times, and the element is still just dirty. When the signal comes, Flutter builds it once, with the latest values.
quiz: You call `setState` ten times before the next beat of the screen. How often is the element built?
- Ten times :: Each call only marks it as dirty. It can't get dirtier than that.
* Once :: At the next beat, Flutter builds it with the latest values.
- Not at all :: Each call also asks for a frame, so a build will come.
part: Four phases, one after the other
1. **Build.** Flutter runs the build method of each dirty element and compares the new widgets with the old ones, as in [[ftree|the three trees]]. The result is a list of render objects that need work.
2. **Layout.** Each parent passes **constraints** down, such as "at most 360 wide". Each child answers with its size. One walk down and up is enough.
3. **Paint.** Render objects write drawing commands into a list: this rectangle, that text. There are still no pixels.
4. **Raster.** The engine turns the list into pixels, using the GPU, the chip made for that. This happens on the **raster thread**, a second worker beside the **UI thread** that runs your Dart code.
Two threads mean two budgets. While one frame is being rastered, the next can already be built. But if either side needs longer than a beat for each frame, pictures are missed.
film: One frame, two threads
U box 2,4 96x42 UI thread
R box 2,52 96x42 Raster thread
s chip 5,20 22x18 setState 10 times
~b fill 28,20 17x18 build
~l fill 46,20 17x18 layout
~p fill 64,20 17x18 paint
~r fill 81,68 17x18 raster
> s hot :: Your code calls setState ten times. Each call only marks the element as dirty.
> s plain; b show hot :: The screen's beat arrives. The dirty element is built once, not ten times.
> b plain; l show hot :: Sizes are worked out next, only where something asked for it.
> l plain; p show hot :: Paint writes a list of drawing commands. There isn't a single pixel yet.
> p plain; r show hot :: The list goes to the raster thread, which makes the pixels with the GPU.
> s hide; b 5,20 good; l 23,20 good; p 41,20 good; r 58,68 38x18 bad "raster: big blur" :: Another frame, with a large blur. Your Dart code was quick, and the frame is late anyway. Look at both threads.
quiz: A large blur makes frames late, although your Dart code is quick. Which phase is too slow?
- Build :: A blur is only one short line there.
- Layout :: That phase passes limits down and sizes up. The blur costs something else.
* Raster :: Turning the commands into pixels is the hard part. It runs on its own thread, with its own budget.
part: How work is skipped
Each phase has its own way to stop early.
- **Build** stops when the new widget is the very same object as the old one. A `const` widget is always the same object, so Flutter goes no further there. A `child` that you pass through a builder works the same way.
- **Layout** stops at a child whose constraints haven't changed and that isn't marked.
- **Paint** stops at a **repaint boundary**, a border around a part with its own command list. `RepaintBoundary` adds one. It costs memory, so use it where one part moves and its neighbours don't.
So the best question isn't "how do I make this faster?" It's "why does this run at all?"
part: A worked example
A payment screen shows a countdown in the corner, "valid for 58 s". The countdown is a variable in the state of the whole screen. Example numbers: on each tick, 400 widgets are built, which takes 9 ms on an old phone. At 120 pictures per second, that's too late.
You move the variable and its timer into a small `Countdown` widget. Now `setState` marks only that element. Three widgets are built, in well under 1 ms. The text usually needs a new layout, and its layer is painted again.
Nothing got faster. 397 builds just don't happen.
part: Common mistakes
- **Working in build.** Sorting 5,000 items or reading JSON there runs again with every rebuild. Prepare the data before, and only show it in build.
- **Calling `setState` during build.** Flutter reports an error, because you'd mark something dirty while it's being cleaned. Change state in a callback.
- **Measuring in debug mode.** Debug builds are much slower. Use profile mode on a real phone.
- **Looking only at build.** Shadows, blurs and large clips are cheap to describe and costly to raster. Compare the two threads first.
ai: It calls `setState` at the top of the screen for a counter in the corner. Everything below is built again, 60 times a second.
do: Watch the rebuilds, then the threads.
1. In `main.dart`, import `package:flutter/widgets.dart` and add the first line to `main`:
``` Dart
void main() {
  debugPrintRebuildDirtyWidgets = true;
  runApp(const MyApp());
}
```
2. Run a debug build, open your busiest screen and tap something small. The console prints a line for each rebuilt widget, starting with "Building" or "Rebuilding". Many names are Flutter's own, because one checkbox alone consists of dozens of widgets. Look for the names of your widgets. If one tap prints half of them, the state is too high up.
3. Move that state into the smallest widget that uses it. Do the same tap again. The list should be much shorter.
4. Remove the line. Set `showPerformanceOverlay: true` in your `MaterialApp` and start it on a real phone:
``` In a terminal
flutter run --profile
```
5. Scroll. The top graph is the raster thread, the bottom one is the UI thread. A red bar at the bottom points to your Dart code, and one at the top points to what you draw.
Without a real phone, do steps 1 to 3 on an emulator. Its rebuild counts are right, but its times say nothing about a phone.
q: The build phase takes 2 ms, and the frame is still late. Where do you look next?
a: First at layout and paint, because they run on the same UI thread and share its budget. Then at the raster thread, which has its own. A blur or a large clip is one short line in build and a lot of work for the GPU. The performance overlay shows both threads, so you can see which one is late before you change any code.
got: For any slow frame you can name the phase, and a fix that belongs to that phase.
ref: Flutter: performance best practices | https://docs.flutter.dev/perf/best-practices
ref: Flutter: rendering performance and the two graphs | https://docs.flutter.dev/perf/ui-performance
sim: rebuild

== fisolate | 0 | Isolates from the inside
what: Dart code runs in an **isolate**: one thread, one event loop, and memory of its own. Nothing is shared with other isolates. They exchange **messages**, and most messages are **copied**.
So moving work to another isolate has a price: starting it, copying the input over, copying the result back. For 2 ms of work, it's a loss. For 200 ms, it's the difference between smooth and frozen.
Some things can be handed over without a copy, such as the final result of an isolate that ends.
know: `compute` and `Isolate.run` do the whole trip for you: start, send, run, return, end.
part: One thread can do one thing
Your Dart code normally runs in one place, the **main isolate**. It has one **thread**, which is a worker that runs code line by line, and one **event loop**, which hands that worker the next job: a touch, a network answer, a frame to build.
`await` doesn't change that. While you wait for the network, the worker is free, because nobody has to calculate anything. But reading a large JSON text is calculation. The worker is busy until it's done, and no frame is built in that time. The screen freezes.
For such work you need a second worker.
part: A second worker with its own memory
In many languages, two threads work on the same objects. One can change a list while the other reads it, and that leads to bugs that appear once a month. Dart avoids this. A second isolate has its own objects, and it can't touch yours. There's nothing to lock, because nothing that can change is shared.
The price is that data has to travel. Isolates send **messages**, and a message is normally a copy. A list with 100,000 objects is walked through and built again on the other side. The sender does that copying, so a huge message can cost you a frame by itself.
There are two exceptions:
- Objects that can never change, such as a `String`, aren't copied. Both sides can safely look at the same one.
- When an isolate ends, it can give away its last result. It won't need it any more. `Isolate.run` and `compute` use this for you.
film: Copied on the way in, handed over at the end
M box 2,4 42x92 Main isolate
W box 56,4 42x92 Worker isolate
d chip 7,20 32x18 list of bytes
~c chip 61,20 32x18 a copy
f chip 7,72 32x18 drawing frames
~r chip 61,46 32x18 finished list
> d hot; f good :: The main isolate has a list of bytes to read. It also has to draw the frames.
> d plain; c show hot :: You send the list to a worker. It gets a copy in its own memory, and copying takes time.
> d hot "changed later"; c plain :: If the main isolate now changes its list, the worker doesn't notice. Nothing is shared, so there's nothing to lock.
> d plain; r show hot :: The worker calculates for a long time. On the main side, the frames go on.
> W dim "Worker ends"; c hide; r 7,46 good :: The worker ends and hands over its result. No second copy is needed, because nobody else is using it.
part: What doesn't travel
Some objects are tied to the place where they were made: an open network connection, a `ReceivePort` (the end that receives messages), a database handle that points to native memory. Sending them fails, or gives you something that doesn't work. Send the file's **path**, not the open file, and open it on the other side.
A function you send takes along the variables that it uses. If it uses a field of your screen, it tries to take the screen with it. That's the usual reason for "object is unsendable" errors. Use a top-level or static function and pass it only what it needs.
A worker can't draw either. Widgets, drawing with `dart:ui` and access to your app's assets through `rootBundle` stay in the main isolate. On the web there are no isolates, and `compute` runs on the main thread.
part: A worked example
A wallet loads 10 MB of old payments as text. In this example, reading them takes 300 ms.
On the main isolate, that's 300 ms without a frame. At 60 frames per second, a frame has about 16.7 ms, so 18 frames are lost.
``` Dart
List<Payment> parse(String text) => [
  for (final j in jsonDecode(text) as List)
    Payment.fromJson(j as Map<String, dynamic>),
];

final all = await Isolate.run(() => parse(text));
```
`parse` is a top-level function. `text` is a string, so it isn't copied. The finished list is handed over at the end. The total may now be 320 ms, but the spinner keeps turning.
part: Common mistakes
- **A new isolate for every small thing.** For 2 ms of work, starting and sending costs more than you win. Collect small jobs, or keep one worker alive.
- **Sending everything to get a little.** If the worker needs three fields, send three fields.
- **Moving waiting instead of work.** A slow server isn't faster in an isolate. Use one only when the processor is busy.
ai: It sends an object that holds a socket or a database handle to an isolate and is surprised by the error. Send plain data, and open what you need on the other side.
do: See the difference on your computer. You only need Dart.
1. Save this as `iso.dart`. The timer ticks every 5 ms, but only if the main isolate is free:
``` Dart
import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:isolate';
Object? parse(String s) => jsonDecode(s);
Future<void> main(List<String> args) async {
  final text = jsonEncode(
      List.generate(int.parse(args[0]), (i) => {'id': i}));
  var ticks = 0;
  Timer.periodic(Duration(milliseconds: 5), (_) => ticks++);
  final w = Stopwatch()..start();
  args[1] == 'here' ? parse(text) : await Isolate.run(() => parse(text));
  print('${w.elapsedMilliseconds} ms, $ticks ticks');
  exit(0);
}
```
2. Compile it, then run the large case both ways:
``` In a terminal
dart compile exe iso.dart -o iso
./iso 1000000 here
./iso 1000000 there
```
On one laptop, this gave "146 ms, 0 ticks" and "223 ms, 42 ticks". The worker took longer in total, but the main isolate stayed awake.
3. Try 1000 instead of 1000000. Both finish almost at once, so the isolate isn't worth it.
q: An isolate parses 10 MB and the total time gets longer. Was it a mistake? And why isn't the text itself copied?
a: Not if a frame was at stake. Starting the worker and moving data costs extra, but the main isolate is free during that time, and the screen keeps moving. Smoothness and total time are two different goals.
The text is a `String`. It can never change, so both isolates can safely use the same one.
got: You can say from the size of the work and of the data whether an isolate helps.
ref: Flutter: concurrency and isolates | https://docs.flutter.dev/perf/isolates
ref: Dart: isolates | https://dart.dev/language/isolates
seq: M Main_isolate smartphone; W Worker_isolate cpu; S Screen monitor
M>W start, here are the bytes :: Starting costs a little, and the input is copied.
M>S frame :: The main isolate goes back to its real job at once.
W# parse 10 MB, 300 ms :: On another processor core, with its own memory.
M>S frame :: Eighteen of these would have been lost.
M>S frame :: The spinner turns, the finger scrolls.
W>M the finished list :: An isolate that ends can hand its last result over without a copy.
M>S the list appears :: One normal frame.

== fchannel | 0 | Talking to the system
what: Flutter draws its own pixels, but the camera, the keystore and the payment terminal belong to the system. There are two roads across.
- **Platform channels:** you send a message by name and wait for an answer. It's asynchronous, and the data is packed and unpacked on both sides.
- **FFI:** you call a C function directly, in the same thread, without waiting for a message. It's fast, and a mistake there can crash the whole app.
Both sides must agree on names and types. Nobody checks that for you, unless a tool generates the code from one definition.
know: Every plugin you use is one of these two. `MissingPluginException` means that nobody was listening on the other side.
part: Two worlds in one app
Your Dart code can calculate and draw, but it doesn't know what a camera is. The system offers the camera to Kotlin and Java on Android, and to Swift and Objective-C on iOS. So your app needs a piece of native code, and a way for Dart to talk to it.
Dart and Kotlin don't share objects. Each has its own memory rules and types. Something has to translate.
part: Road one: a channel
A **platform channel** works like letters. The letter has the name of the channel, the name of a method and some data. It's packed into bytes, carried to the native side and unpacked there. The answer comes back the same way.
Only simple data fits in: numbers, text, true and false, byte lists, and lists and maps of these. Your own classes don't.
On the Dart side, you get a `Future`, a promise for an answer that comes later. By default, the native code runs on the system's **main thread**, the one that also handles touches. Long work there has to move to a background thread.
On the native side, someone has to be registered under that name. If not, you get a `MissingPluginException`. A typical cause is a plugin that was added while the app was running: hot reload brings new Dart code, but no new native code.
film: The answer that never comes
D box 2,4 36x92 Dart
N box 62,4 36x92 Native
a chip 6,18 28x18 await key
~m chip 40,18 20x18 key?
h chip 66,18 28x18 handler
~u chip 66,46 28x18 finger dialog
~z chip 6,72 28x18 timeout, error
> a hot; m show hot :: Dart asks for a key and waits. The question crosses over as a small packed message.
> m hide; h hot; u show hot :: The native handler gets it and shows a fingerprint dialog.
> u bad "cancelled"; h plain :: The user closes the dialog. The code for this case forgot to answer.
> u hide; h dim :: On the native side, everything looks finished. No crash, and no line in the log.
> a bad "still waiting" :: The future in Dart never completes. The spinner turns forever.
> a plain; z show good :: So the native side must answer on every path, and Dart needs a time limit for the case that it doesn't.
part: Road two: a direct call
**FFI** means foreign function interface. Dart calls a function in a C library directly, like one of its own. No letter, no packing, and the result is there on the next line.
That suits libraries that calculate a lot, such as encryption or image processing. But the call blocks: while the C function works, your Dart code stands still. And C has no safety net. A wrong address ends the whole app, and no `try` in Dart can catch it.
part: Let a tool write both sides
The weak point of a channel is agreement. The names are plain text, and the types are guesses. **Pigeon**, a tool by the Flutter team, solves that. You describe the functions once in Dart, and it generates the code for Dart, Kotlin and Swift. A wrong name is then an error when you build, not when your user taps.
part: A worked example
You want the battery level. This is the Dart side:
``` Dart
const channel = MethodChannel('demo/battery');

Future<int?> batteryLevel() async {
  try {
    return await channel
        .invokeMethod<int>('level')
        .timeout(const Duration(seconds: 3));
  } on PlatformException {
    return null; // native code said: error
  } on TimeoutException {
    return null; // native code said nothing
  }
}
```
The first line names the channel. `invokeMethod<int>` sends the method's name and expects a whole number. An error from the native side arrives as a `PlatformException`. The time limit covers silence.
`MissingPluginException` isn't caught here, on purpose. It means that the app was built wrongly, and you want to see that during development.
part: Common mistakes
- **Answering twice.** A native callback fires two times and both answer. Flutter's Android side throws an error for the second answer, and the app can crash. Remember whether you've answered.
- **Mixing up number types.** Native code sends `3`, Dart expects a `double`, and it fails only for round values. Read it as `num` and convert it.
- **Sending big data often.** Camera pictures through a channel are copied for every frame. Keep them on the native side.
- **Testing one system.** The iOS half is separate code. Run it too.
ai: It writes the Dart side and the Android side, and forgets iOS. Or it returns a whole number on one side and expects a decimal on the other.
do: Build the smallest channel there is. You need a Flutter project and an Android emulator.
1. Add the Dart code from above to a screen, and call it from a button that prints the result. The file needs two imports: `dart:async` for `TimeoutException` and `package:flutter/services.dart` for the channel. Run the app and tap. The log shows `MissingPluginException`: nobody is listening.
2. In `MainActivity.kt`, replace the class with this. Android Studio offers the imports:
``` Kotlin
class MainActivity : FlutterActivity() {
  override fun configureFlutterEngine(e: FlutterEngine) {
    super.configureFlutterEngine(e)
    val m = e.dartExecutor.binaryMessenger
    MethodChannel(m, "demo/battery")
      .setMethodCallHandler { call, result ->
        if (call.method == "level") result.success(82)
        else result.notImplemented()
      }
  }
}
```
3. Stop the app and start it again, because native code has changed. Tap, and you get 82.
4. Delete `result.success(82)` and leave the braces `{}` in its place. Restart and tap. After three seconds you get `null`. Without the time limit, you'd wait forever.
q: You send 60 pictures a second from the camera through a channel. What will you notice, and what do you do instead?
a: Late frames and a warm phone. Each picture is packed, copied and unpacked, and that's megabytes every time. Keep the picture on the native side, let Flutter show it as a **texture**, which is a picture that already lies in graphics memory, and send only results through the channel, such as "code found".
got: You can read a plugin's native code and find where its error got lost.
ref: Flutter: platform channels | https://docs.flutter.dev/platform-integration/platform-channels
ref: Flutter: call native code with FFI | https://docs.flutter.dev/platform-integration/bind-native-code
seq: D Dart_code file-text; C Channel git-branch; N Native_code smartphone; O System shield
D>C "getBalanceKey", id 7 :: A name and some plain data, packed into bytes.
C>N unpack and find the handler :: Nobody registered for this name? Then you get MissingPluginException.
N>O ask the keystore :: The part that only native code can do.
O>N here you are :: Perhaps after a fingerprint dialog, perhaps never.
N>C answer or error :: The native side must answer exactly once, on every path.
C>D your future completes :: If the native side forgets to answer, this never happens, and no error appears either.
N!C two answers :: The other classic: a callback that fires twice, and the app crashes.

== fengine | 0 | The engine and its threads
what: Under your Dart code sits an engine, mostly written in C++. It runs Dart, lays out text, talks to the GPU and to the system.
Today, on phones, Dart code runs on the **platform's main thread** by default. Drawing happens on a separate **raster thread**. Loading pictures uses more threads.
The renderer is called **Impeller**. Its small programs for the GPU, the **shaders**, are compiled when the engine is built. The older renderer compiled them on the phone when they were first needed, and that caused the famous stutter in first animations.
know: "It stutters only the first time" was the shader problem. If you still see it, look for something else: first load of a font, a picture, a large route.
part: What's under your widgets
A widget is only a description. Something has to turn it into light on a screen. In Flutter, that's three layers:
- The **framework** is Dart. It holds widgets, layout and gestures.
- The **engine** is mostly C++. It runs your Dart code, shapes text and talks to the **GPU**, the chip that colours pixels.
- The **embedder** is a small native part, one for each system. It starts the engine, gives it a surface to draw on, and passes on touches.
On Android, the embedder lives in an activity, and on iOS in a view controller.
part: Two halves of a frame
Making a frame has two halves, and a different thread does each. A **thread** is a worker that runs code line by line.
1. The **UI half** runs your Dart code: build, layout, paint. "Paint" is misleading, because no pixel is made here. The result is a list of drawing commands, the **layer tree**.
2. The **raster half** takes that list and turns it into work for the GPU. It has a thread of its own, the **raster thread**.
While the raster thread draws frame 1, your Dart code can prepare frame 2. Each half has its own limit. At 60 frames per second, that's about 16.7 ms.
So "my frame is slow" is really two questions. A slow UI half means too much Dart work. A slow raster half means that the picture is expensive: large blurs, many layers, huge images.
part: Who shares the main thread
Flutter used to run Dart on a thread of its own, next to the system's **main thread**. Each call between them had to change threads. Today, on Android and iOS, Dart runs on the main thread itself.
That makes direct calls to the system simpler. It also means that everything on that thread now stands in one line: touches, your Dart code, and the native code of your plugins.
film: One slow plugin, two missing pictures
A text 2,2 60x11 Main thread
B text 2,33 60x11 Raster thread
C text 2,64 60x11 Screen
~a fill 2,14 20x16 build 1
~r fill 24,45 20x16 draw 1
~x fill 46,76 24x16 picture 1
~b fill 24,14 20x16 build 2
~p fill 46,14 50x16 plugin works
~s fill 46,45 20x16 draw 2
~y fill 72,76 24x16 picture 2
> a show hot :: Time runs from left to right. Dart builds frame 1 on the main thread.
> a plain; r show hot; b show hot :: The raster thread draws frame 1. In the same moment, Dart already builds frame 2.
> r plain; b plain; x show good; s show hot; p show bad :: Picture 1 appears. Now a plugin starts slow native work, and it runs on the main thread.
> s plain; y show good :: Picture 2 still appears, because it was already built.
> y bad "2 again" :: But nobody could build frame 3. The raster thread has nothing to draw, so the old picture stays.
part: Why the first animation used to stutter
A **shader** is a small program that runs on the GPU and calculates colours. The older renderer, Skia, made them on the phone when an effect was first needed. That could take longer than a frame, so the first run of an animation stuttered and the second one didn't.
**Impeller**, the newer renderer, uses a fixed set of shaders that are compiled when the engine is built. It's used on iOS, and on Android from API level 29. Older or unsuitable Android phones fall back to another way of drawing, so test on one of them too.
part: A worked example
A payment list stutters. The timeline shows two frames, with invented numbers:
- Frame A: UI 5 ms, raster 31 ms.
- Frame B: UI 88 ms, raster 4 ms.
Frame A has little Dart work, so rebuilding fewer widgets won't help. The picture is the problem. You find a blur over the whole list, make it smaller, and raster falls to 7 ms.
In frame B, the Dart part looks slow, but your functions add up to only 6 ms. The other time is a plugin that reads a file on the main thread. Its native code must move to a background thread.
part: Common mistakes
- **Judging speed in debug mode.** Debug code is slow on purpose. Measure in profile mode, on a real phone.
- **Fixing the wrong half.** Look at which half is late first.
- **Blaming shaders today.** A first-time stutter is now more often a large image, a font, or a lot of first work in one frame.
- **Trusting old thread rules.** Advice such as "native work can't block Dart" was written for separate threads.
ai: It suggests recording shaders and shipping them with the app. That was advice for the old renderer. Ask which renderer a performance tip is for.
do: Find the two halves of a frame. A real phone gives true numbers. The times from an emulator say little, but it shows the same structure.
1. Start your app with `flutter run --profile` on a phone, or with `flutter run` on an emulator.
2. Open the DevTools link from the terminal and choose "Performance".
3. Scroll through a long list. Each frame has two bars, one for UI and one for raster.
4. Click a frame and find the build, layout and paint steps, then the raster work.
5. Now put this line into the `build` method of a list row and scroll again:
``` Dart
sleep(const Duration(milliseconds: 20)); // dart:io
```
The UI bar grows, and the raster bar doesn't. Remove the line, and wrap the list in a strong `ImageFiltered` blur. On a phone, the raster bar should now be the one that grows.
q: Dart now shares a thread with the system's main thread. What gets easier, and what gets riskier?
a: Calls into the system get easier, because they don't have to change threads. The risk is that everything stands in one line. Slow native code in a plugin blocks your frames, because Dart can't build while it runs. Slow Dart code blocks the system's messages too, so Android may show its "not responding" message.
got: You can explain a Flutter timeline to a native developer, thread by thread.
ref: Flutter: Impeller | https://docs.flutter.dev/perf/impeller
ref: Flutter: merged threads | https://docs.flutter.dev/release/breaking-changes/macos-windows-merged-threads
arch: D Your_Dart_code file-text 0,0; F Framework layers 1,0; L Layer_tree clipboard-list 2,0; R Raster_thread server-cog 2,1; G GPU zap 2,2; S Screen smartphone 1,2; P System_messages bell 0,1
P>D touch, on the main thread :: System messages and Dart code share this thread on phones.
D>F setState :: You describe. The framework finds what changed.
F>L build, layout, paint :: The result is a list of drawing commands, not pixels.
L>R hand it over :: The main thread is free for the next frame. Two frames can be in the works at once.
R>G Impeller draws :: The shaders were compiled long before, when the engine was built.
G>S at the next beat :: The picture appears.
P!D a plugin works for 80 ms here :: Native work on the shared thread costs Flutter's frames too.

== fembed | 0 | Native views and existing apps
what: Sometimes a map, a web page or a card field must be a **real native view** inside a Flutter screen. That's a **platform view**. Two worlds that each draw on their own now have to appear in one picture, in step.
On Android there are several ways to do it, and each gives something up: smooth scrolling, exact touch handling, or accessibility. iOS has one.
The other direction is **add-to-app**: one Flutter screen inside an existing native app. The engine takes memory and time to start, so start it early and share it.
know: A map that lags behind the list while scrolling is two systems that aren't in step.
part: Flutter is one big picture
To the system, your Flutter screen is one surface with a picture on it. The buttons in it aren't real Android or iOS buttons. Flutter has painted them.
That's fine until you need something that exists only as a real native **view**, which is the system's word for a piece of the screen that draws itself. A web page is one. So are many maps, video players with copy protection, and card fields from payment companies. Drawing them again in Flutter would be too much work, or isn't allowed.
A **platform view** puts such a view inside your Flutter screen.
part: Two painters, one picture
Flutter paints its part, and the system paints the native view. Each has its own rhythm. When you scroll, both have to move by the same distance in the same frame. If one is late, you see a gap.
film: The map that lags behind
P box 2,4 46x92 Your screen
m chip 7,18 36x24 map
t chip 7,46 36x12 Address
F chip 56,18 40x18 Flutter paints
S chip 56,60 40x18 System paints
> F hot; S hot :: Flutter paints the address. The system paints the map. Together they look like one screen.
> t 7,68 hot; S bad "still working" :: The user scrolls. Flutter has moved its part, but the map isn't ready yet.
> m bad; t plain :: For a moment, there's a gap. That's what people call "the map swims".
> F bad "waits"; S hot "System paints" :: To avoid the gap, Flutter can wait for the system in each frame. Now both must be fast.
> m 7,40 good; F good "together"; S good "together" :: The two arrive in step. The price is that every frame is as slow as the slower painter.
part: The price on each system
On **Android**, there are two main ways. In the first, the native view draws into a **texture**, a picture in graphics memory, and Flutter treats it like any image. Scrolling is good, but some views, such as those that bring their own drawing surface, don't work well. In the second, called **hybrid composition**, the real view sits among Android's other views. It behaves as it should, but Flutter's drawing then moves to the main thread, and frames can suffer. Newer ways are being developed, so check the current documentation.
On **iOS**, there's only hybrid composition. Some of Flutter's effects don't work fully over such a view.
In both cases, there's more to check: does the keyboard open, who gets a swipe, and does the **screen reader**, the tool that reads the screen aloud, go through everything in the right order?
part: The other direction: Flutter in an old app
**Add-to-app** puts a Flutter screen into an existing native app. Now a Flutter **engine** has to be started, the part that runs Dart and draws. That takes time and memory, and the user sees an empty screen while they wait.
So start the engine before it's needed, for example on the screen before. That's called **pre-warming**. If you need several Flutter screens in different places, create the engines from one engine group. They share much of their memory, so each further one is small.
The hard part is rarely the drawing. It's the border: who owns the back button, and how does the Flutter screen learn that the user is logged in?
part: A worked example
A shop shows 20 branches in a list, each with a small map. The first version puts a native map view in each row. In this example, eight are alive at once while scrolling, and frames take 40 ms.
1. Each row gets a **picture** of the map from the server. Now the list is pure Flutter.
2. A tap opens one screen with one real map that people can move.
3. On that screen, the map stays in place and the text scrolls below it, so nothing has to move in step.
The user loses nothing, because nobody moves a map that's as big as a stamp.
part: Common mistakes
- **Hiding the view with an animation.** Fading or clipping a native view costs extra. Swap it for a picture first, then animate.
- **Testing only on a new phone.** The two painters fall out of step on slow ones.
- **Two navigation systems without a plan.** Decide which side owns the back button before the first screen.
- **Two logins.** Let the native app own the session and hand it to Flutter, not a copy that gets old.
ai: It puts a native view into every row of a list. One is fine. Twenty is a slideshow.
do: Feel the price of a native view. You need a Flutter project and an emulator. An old phone shows it better.
1. Add the web view plugin with `flutter pub add webview_flutter`, and import `package:webview_flutter/webview_flutter.dart` in your file.
2. Create the controller in the state of a screen:
``` Dart
final web = WebViewController()
  ..loadRequest(Uri.parse('https://flutter.dev'));
```
3. Show it between two texts:
``` Dart
ListView(children: [
  const Text('Before'),
  SizedBox(height: 300, child: WebViewWidget(controller: web)),
  for (var i = 0; i < 50; i++) Text('Row $i'),
])
```
4. Stop the app, start it again and scroll. Put your finger on the web page and swipe. Who scrolls, the page or the list? Two worlds want the same touch here. By default, a native view gets only the gestures that no Flutter widget claims, so expect the list to move.
5. Now show ten web views, each with its own controller. Scroll and compare.
6. Turn on TalkBack or VoiceOver and swipe through. It should read "Before", the page, then "Row 0".
q: Your bank app has 200 native screens, and the new team knows Flutter. Rewrite? And what does the user see if you start the engine only when they tap?
a: Don't rewrite. Add one Flutter screen for something new and self-contained. Measure size, start time, and how well navigation and login pass across the border. Decide about the next screen with those numbers.
If the engine starts at the tap, the user looks at an empty screen until it's ready. Start it one screen earlier.
got: You can name the price of each native view on a screen before you add it.
ref: Flutter: native Android views | https://docs.flutter.dev/platform-integration/android/platform-views
ref: Flutter: add to an existing app | https://docs.flutter.dev/add-to-app
decide: Do you need a native view here?
@1 Is there a pure Flutter version that's good enough?
Yes -> =Use it. It scrolls, clips and animates with everything else.
No -> 2
@2 Can you show a picture of it until someone taps, such as a map preview?
Yes -> =Show the picture, and open the native view on its own screen.
No -> 3
@3 Is it one view on the screen, or many in a list?
One -> =A platform view is fine. Test scrolling on an old phone, the keyboard and the screen reader.
Many -> =Think again: draw the list natively, or draw the content yourself from data. Many native views in one list will stutter.

== fcompile | 0 | Two compilers: JIT and AOT
what: Dart has two ways to run. During development, a virtual machine compiles code **just in time** and can accept new code while the app runs. That's **hot reload**. For a release, everything is compiled to machine code **ahead of time**. There's no compiler in the app any more.
So the two builds behave differently. Debug has assertions, no optimizing for speed, and extra checks. A release drops unused code (**tree shaking**) and starts fast.
Between them is **profile** mode: compiled like a release, with just enough tooling to measure.
know: Hot reload keeps your state and rebuilds the screen. That's why a change in `initState` seems to do nothing.
part: Two wishes that don't fit together
The processor understands only **machine code**, simple instructions as numbers. A **compiler** translates your Dart code into it. The question is **when**.
As a developer, you want to change a line and see it at once. So the translation has to happen while the app runs. As a user, you want an app that starts immediately and never stops to translate. So it has to be finished before the download.
No single build does both well. Dart has two compilers, and you use each at the right time.
part: While you develop: just in time
In a debug build, your app contains a **virtual machine**, a program that runs Dart code and translates it when it's needed. That's called **JIT**, for "just in time".
Because the translator is in the app, it can accept new code at any moment. **Hot reload** uses that. It sends the changed code, swaps it in, and asks Flutter to build the widgets again. Your objects stay as they are.
That's also its limit. Code that has already run doesn't run again: not `main()`, not `initState()`, and not the start value of a global variable. For those, use **hot restart**, which throws the state away. Changes in native code need a full new build.
film: New code, old state
E box 2,4 38x92 Your editor
e chip 6,20 30x18 "Shop"
V box 48,4 50x92 Running app
j chip 53,18 40x18 compiler
c chip 53,42 40x18 build: "Shop"
s chip 53,66 40x18 basket = 7
> c hot; s hot :: A debug build is running. It has code, a state with 7 things in the basket, and a compiler inside.
> c plain; s plain; e hot "My shop" :: You change the title in your editor and save.
> e plain; j hot :: The changed code goes to the app. The compiler inside translates it.
> j plain; c good "build: My shop"; s good :: The new code replaces the old, and the screen is built again. The basket still holds 7 things.
> e hot "basket = 0" :: Now you change the start value of the basket. You reload, and nothing happens. The start already took place.
> V "Release app"; e bad "no way in"; j hide; c plain; s plain :: In a release, the compiler isn't there. Nothing can translate new code, so hot reload is impossible.
part: For your users: ahead of time
For a release, the whole program is translated on your computer. That's **AOT**, for "ahead of time". The app contains finished machine code and a small **runtime**, which still handles things like cleaning up memory.
Because the compiler sees everything at once, it can do two things:
- **Tree shaking.** It starts at `main` and follows each call. What nobody reaches isn't put into the app.
- **Optimizing for good.** It knows which classes exist, so it can use shorter ways.
**Assertions**, the checks you write with `assert`, are removed. Error displays differ too. When a widget fails to build, you see a red area with a message in debug, and only a grey area in a release.
**Profile** mode is a release with measuring tools left in. Use it for all speed questions.
part: What follows for shipping
Your app can't load new Dart code later. The stores restrict downloaded code as well. So plan for the day when a release has a bug: switch features off from the server, and keep texts and rules on the server where that makes sense. There's more in [[mflag|feature flags and kill switches]].
part: A worked example
Someone reports: "The list is slow, 40 ms per frame." You ask which build that was. It was debug.
In profile mode, on the same phone, the frame takes 9 ms in this example. At 60 frames per second, there are 16.7 ms, so nothing has to be repaired.
Then a second report: "It works for me, but the release shows an empty page." The code contains this line:
``` Dart
assert(loadSettings());
```
In debug, the check calls the function, and the settings are loaded. In a release, the whole line is gone, and with it the loading. The repair is to call it outside and check only the result:
``` Dart
final ok = loadSettings();
assert(ok);
```
part: Common mistakes
- **Work inside an `assert`.** It disappears in the release. Put only checks there.
- **Testing only in debug.** Test the release build before you ship, because timing and checks differ.
- **Trusting the screen after many reloads.** You may see new code with old state that a fresh start would never give. Do a hot restart before you call something done.
- **Hiding secrets in compiled code.** Machine code is harder to read, but texts in it can still be found.
ai: It judges speed from a debug run, or tells you to "just download new Dart code". A release has no compiler to run it, and the stores restrict downloaded code.
do: See both compilers on your computer. You only need Dart.
1. Save this as `modes.dart`:
``` Dart
void main() {
  assert(() {
    print('assertions are on');
    return true;
  }());
  print('hello');
}
```
2. Run it with checks, as a debug build does. You'll see both lines:
``` In a terminal
dart run --enable-asserts modes.dart
```
3. Compile it ahead of time and run the result. You'll see only "hello":
``` In a terminal
dart compile exe modes.dart -o modes
./modes
```
4. Change "hello" to "hi" and run `./modes` again. It still says "hello". The file has no compiler and doesn't know your source. A released app is in the same position.
5. If you have a phone, scroll the same list with `flutter run` and with `flutter run --profile`, and compare the frame times.
q: Can you ship a bug fix to a released app without the store? And why does a change in `initState` seem to do nothing after a hot reload?
a: Not with plain Flutter. The release has no compiler, so it can't take new Dart code. You can prepare for it: feature flags, content from the server, a kill switch. Some services patch the code itself. Read the store rules and the security questions before you use one.
Hot reload keeps the state. `initState` already ran when the state was created, and it doesn't run again. A hot restart runs it.
got: You know which build a number came from before you believe it.
ref: Flutter: build modes | https://docs.flutter.dev/testing/build-modes
ref: Flutter: hot reload and its limits | https://docs.flutter.dev/tools/hot-reload
arch: S Dart_source file-text 1,0; J JIT_in_the_VM refresh-cw 0,1; A AOT_compiler cpu 2,1; D Debug_app smartphone 0,2; R Release_app rocket 2,2
S>J while you develop :: Compiled in pieces, when they're needed.
J>D run :: With assertions and extra checks. It's slower, and that's fine.
S>J you change one line :: Only the changed code is sent.
J>D hot reload :: New code, old state. The screen is built again.
S>A for a release :: The whole program at once.
A>A drop what nobody uses :: Tree shaking. Then real optimizing.
A>R machine code :: It starts fast, and there's no compiler inside.
J!R hot reload a released app :: Not possible. What you ship is what you shipped.
