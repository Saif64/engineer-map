== ftree | 2 | Three trees
what: What you write is a tree of **widgets**: cheap descriptions that never change. "A red box with this text." Flutter throws them away and makes new ones all the time.
Behind it lives a tree of **elements**. An element is a widget's place in the running app. It holds the **state**, and it stays while widgets come and go.
The third tree has **render objects**. They know sizes and positions, and they paint. They're expensive, so Flutter keeps them and changes only what's different.
know: "Everything is a widget" is true for what you type. What's on the screen is the other two trees.
ai: It moves a widget into a helper method "for performance". That changes nothing. A separate widget gets its own element, and that's what can be skipped.
do: Open the inspector on your own screen and look at the widget tree and the render tree side by side. Count both. Explain why one is so much smaller.
q: You swap two rows in a list, and the ticked checkbox stays in the first position. Why?
a: The state lives in the element, and elements are matched by position and type. Flutter saw two rows of the same type in the same places and only updated their descriptions. A **key** tells it which row is which.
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
ai: It calls `setState` at the top of the screen for a counter in the corner. Everything below is built again, 60 times a second.
do: Turn on rebuild counts in the tools and use your busiest screen. Find the widget that's rebuilt most and doesn't change. Move the state down, closer to the place that uses it.
q: The build phase takes 2 ms, and the frame is still late. Where do you look next?
a: Layout and paint on the same thread, then the raster thread. A blur or a large clip costs almost nothing in build and a lot in raster. The performance overlay shows both graphs.
got: For any slow frame you can name the phase, and a fix that belongs to that phase.
ref: Flutter: performance best practices | https://docs.flutter.dev/perf/best-practices
ref: Flutter: rendering performance and the two graphs | https://docs.flutter.dev/perf/ui-performance
sim: rebuild

== fisolate | 0 | Isolates from the inside
what: Dart code runs in an **isolate**: one thread, one event loop, and memory of its own. Nothing is shared with other isolates. They exchange **messages**, and most messages are **copied**.
So moving work to another isolate has a price: starting it, copying the input over, copying the result back. For 2 ms of work, it's a loss. For 200 ms, it's the difference between smooth and frozen.
Some things can be handed over without a copy, such as the final result of an isolate that ends.
know: `compute` and `Isolate.run` do the whole trip for you: start, send, run, return, end.
ai: It sends an object that holds a socket or a database handle to an isolate and is surprised by the error. Send plain data, and open what you need on the other side.
do: Parse a 200 KB file and a 10 MB file, on the main isolate and in another one. Measure the total time and the late frames. Find the size at which it starts to pay off.
q: An isolate parses 10 MB and the total time gets longer. Was it a mistake?
a: Not if a frame was at stake. The user waits a few milliseconds more, and the screen keeps moving. Smoothness and total time are two different goals.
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
ai: It writes the Dart side and the Android side, and forgets iOS. Or it returns a whole number on one side and expects a decimal on the other.
do: Write a tiny plugin that reads the battery level on both systems. Then make the native side throw an error, and make it answer after ten seconds. Look at what your Dart code does.
q: You send 60 pictures a second from the camera through a channel. What will you notice?
a: Packing, copying and unpacking megabytes for each frame. Keep the picture on the native side, hand Flutter a texture to show, and send only results through the channel, such as "code found".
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
ai: It suggests recording shaders and shipping them with the app. That was advice for the old renderer. Check the date of any performance tip.
do: Record a timeline in profile mode. Find the UI work and the raster work of one frame, and see how they overlap with the next one.
q: Dart now shares a thread with the system's main thread. What gets easier, and what gets riskier?
a: Calls into the system can be made directly, without hopping between threads. But slow native code in a plugin now blocks your frames as well, and slow Dart code can cause a system "not responding" message.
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
ai: It puts a native view into every row of a list. One is fine. Twenty is a slideshow.
do: Put a web view between two Flutter texts in a scrolling page. Try it on an old phone. Turn on the screen reader and see in which order it reads.
q: Your bank app has 200 native screens, and the new team knows Flutter. Rewrite?
a: No. Add one Flutter screen for something new and self-contained. Measure size, start time and how well navigation and login pass across the border. Decide about the next screen with those numbers.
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
ai: It judges speed from a debug run, or tells you to "just download new Dart code". A release has no compiler to run it, and the stores restrict downloaded code.
do: Measure the same scroll in debug and in profile mode on one phone. Write the factor on a note. Remember it when someone says "Flutter is slow".
q: Can you ship a bug fix to a released app without the store?
a: Not with plain Flutter. You can prepare for it: feature flags, content from the server, a kill switch. Some services patch the code itself. Read the store rules and the security questions before you use one.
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
