== mmain | 1 | The main thread
what: One thread draws the screen and handles touches. It takes work from a queue, one piece at a time. While it's busy with your work, it can't draw and it can't answer a finger.
A short block drops frames. A long one looks like a frozen app. After **5 seconds** without a reaction to a touch, Android shows "App isn't responding".
The rule: on the main thread, only decide and draw. Files, parsing, big loops and encryption go elsewhere.
know: `async` doesn't move work to another thread. Decoding a big JSON inside an async function still blocks the screen, just a little later.
ai: It wraps heavy work in `async` or a coroutine and says it's in the background. Ask it which **thread** runs the loop.
do: Decode a 5 MB JSON file on the main thread while a list scrolls. Record a trace and find the gap. Move the work to another thread or isolate, and record again.
q: A function awaits a file and then sorts 200,000 rows. Which part hurts the screen?
a: The sort. While waiting for the file, the thread is free. The sort is real work, and it runs on whatever thread continues, which is the main one unless you moved it.
got: You can point at a line of code and say which thread runs it and for how long.
ref: Android: keep your app responsive | https://developer.android.com/topic/performance/vitals/anr?hl=en
ref: Apple: understanding hangs in your app | https://developer.apple.com/documentation/xcode/understanding-hangs-in-your-app
sim: jam

== mframe | 1 | The frame budget
what: The screen asks for a new picture at a fixed beat: 60 times a second is one every **16.7 ms**, and 120 times is one every **8.3 ms**. Miss the beat, and the old picture stays for one more. That's **jank**.
Being late by a little costs as much as being late by a lot: either way, you wait for the next beat.
Averages hide this. An average of 9 ms can contain one frame of 60 ms, and the finger feels only that one.
know: You've seen the red bars in a performance overlay. Each one is a frame that took longer than its budget.
ai: It answers "make it faster" with small changes everywhere. Without a trace nobody knows which part of the frame is late.
do: Turn on the frame overlay on a cheap phone and scroll your longest list. Count the late frames in ten seconds. Then do it on a 120 Hz phone, where the budget is half as big.
q: Your frames take 17 ms on a 60 Hz screen. How many frames per second do people see?
a: In the simplest design about 30: each picture misses its beat and waits for the next one, so 0.3 ms too much halves the rate. Real phones keep an extra picture ready, so they stay near 60 and drop one every second or so. You feel that as a regular hiccup.
got: You can turn "it feels slow" into a number of late frames and a place in the trace.
ref: Android: slow rendering | https://developer.android.com/topic/performance/vitals/render?hl=en
ref: Android: how VSYNC works | https://source.android.com/docs/core/graphics/implement-vsync
sim: frames

== mstart | 1 | App start, tap to first screen
what: A **cold start** builds everything from nothing: the process, the runtime, your libraries, the first screen, the first data. A **warm** or **hot** start finds part of it still in memory.
Two numbers matter: when the **first frame** appears, and when the screen is **useful**. A quick empty screen that loads for three seconds isn't fast.
The usual cause of a slow start is simple: every library wants to be set up first. Most of them can wait.
know: Look at your `main()`. Every `await` before the first frame is time that people spend looking at a logo.
ai: It adds each new library's setup to the start of the app, because every library's guide says so. Ten guides later, the start takes four seconds.
do: Measure ten cold starts on a slow phone and take the median. List everything that runs before the first frame. Move half of it to after the frame and measure again.
q: Your start takes 2 seconds, and 1.2 of them are a network call for settings. What do you do?
a: Start with the last saved settings and fetch new ones in the background for next time. The first launch uses defaults that ship with the app. A start should never depend on a network.
got: You know your app's cold start on a cheap phone as a number, and what it's made of.
ref: Android: app startup time | https://developer.android.com/topic/performance/vitals/launch-time?hl=en
ref: Apple: reducing your app's launch time | https://developer.apple.com/documentation/xcode/reducing-your-app-s-launch-time
bars: An example of a slow cold start, in milliseconds | ms
Create the process | 250 | the system's part, not yours
Load libraries and the runtime | 300 | fewer and smaller libraries help
Set up eight SDKs | 700 | analytics, crash reports, ads. Most can wait until after the first frame
Fetch settings from the network | 600 | use the saved copy and refresh later
Build and draw the first screen | 150 | the only part the user asked for

== mlist | 2 | Lists that never stutter
what: A list of 10,000 rows shows about ten. So a good list builds only the visible rows and a few more, and **reuses** them as you scroll. This is **virtualization** or recycling.
It breaks in three ways: rows that are expensive to build, rows whose height is only known after building them, and work that starts while a row scrolls into view.
Prepare the row's data **before** it's needed. A row should only place text and pictures that are ready.
know: `ListView.builder` does this and `ListView(children: …)` doesn't. A shrink-wrapped list inside another scroll view switches it off again.
ai: It puts a list inside a scrolling column and fixes the error message by letting the list take its full height. Now all 10,000 rows are built at once.
do: Show 5,000 payments in the wrong way and in the right way. Compare memory, time to the first frame and late frames. Keep both numbers in your notes.
q: A row formats a date, a currency and a name each time it's built. It takes 0.4 ms. Is that a problem?
a: A fast scroll can bring in ten rows in one frame. That's 4 ms of an 8 ms budget, before layout and drawing. Format once when the data arrives, and keep the result.
got: You can look at a list and say how many rows exist right now, and prove it.
ref: Android: RecyclerView, the classic recycling list | https://developer.android.com/develop/ui/views/layout/recyclerview?hl=en
ref: Flutter: work with long lists | https://docs.flutter.dev/cookbook/lists/long-lists
sim: recycle

== mimage | 2 | Pictures and what they really cost
what: A JPEG is small only on disk. To show it, the phone unpacks it to about **4 bytes per pixel**. So a 120 KB file of 2000 × 1500 pixels becomes about 12 MB in memory, whatever size you show it at.
Three habits solve most of it: ask the server for the **size you'll show**, decode to that size, and keep a **memory cache** and a **disk cache** with limits.
Unpacking also takes time. Do it away from the main thread.
know: The `cacheWidth` setting on an image is this: decode for the space you have, not for the size of the file.
ai: It loads the original picture into a 48-pixel avatar. On its test data that's invisible. With a hundred contacts and phone photos, the app is closed for using too much memory.
do: Show 50 camera photos in a grid, first as they are, then decoded to the size of the cell. Note the memory for both. Work out the numbers by hand first.
q: The designer wants avatars of 40 points on a screen with 3 pixels per point. What size do you ask for, and what does each cost in memory?
a: 120 × 120 pixels. That's 14,400 pixels at 4 bytes, about 58 KB. The original photo at 4000 × 3000 would be 48 MB, over 800 times as much.
got: You can estimate a screen's picture memory in your head before you build it.
ref: Android: optimize bitmap memory | https://developer.android.com/topic/performance/graphics/manage-memory?hl=en
ref: Android: load large bitmaps | https://developer.android.com/topic/performance/graphics/load-bitmap?hl=en
sim: bitmap

== mprofile | 2 | Measure first, then fix
what: Performance work has one order: **reproduce, measure, find the cause, change one thing, measure again**. Skip a step and you're guessing.
Measure a **release-like build on a slow, real phone**. Debug builds have extra checks and lie. Emulators borrow your laptop's processor and lie as well.
Read a trace from the outside in. Find the late frame, see which thread was busy, then see what it was doing.
know: Flutter has a separate profile mode for exactly this reason. Debug mode runs code in a different way.
ai: Asked about a slow screen, it lists ten well-known tips. One of them may be your problem. A trace tells you which, in two minutes.
do: Find a screen that feels slow. Write down your guess about the cause. Record a trace, find the real cause, and compare. Do this ten times and see how often you guess right.
q: You make a function three times faster, and the screen isn't any smoother. What happened?
a: It wasn't what the frame was waiting for. If it took 1 ms of a 30 ms frame, you gained under a millisecond. Fix the largest part of the late frame, or nothing changes.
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
know: "Constraints go down, sizes go up, parent sets position." You know the sentence. The same idea sits under Compose and, in another form, under SwiftUI.
ai: It fixes an overflow by wrapping things in more boxes until the message goes away. Ask it which parent gave which limit to which child.
do: Take a layout error from your own app. Draw the chain on paper: each parent's limits and each child's answer. Find the first place where the answer can't fit.
q: Why does a list inside a scrolling column complain about unlimited height?
a: The column asks its child how tall it wants to be, with no upper limit. A list wants all the height it can get. "Everything" isn't a number, so there's no answer.
got: You can predict the size of a nested element without running the app.
ref: Flutter: understanding constraints | https://docs.flutter.dev/ui/layout/constraints
ref: Android: the phases of a Compose frame | https://developer.android.com/develop/ui/compose/phases?hl=en
sim: constraints

== manim | 0 | Animation and touch
what: Animation explains what just happened: where a thing came from and where it went. If it explains nothing, leave it out.
Good motion follows three rules. It **starts at once**, because a finger notices a delay of a tenth of a second. It can be **interrupted**: grab a sheet halfway and it follows your finger. And it changes only **cheap things**: position, scale and opacity, not layout.
A finger expects physics. When you let go, speed should carry on, so springs feel better than fixed times.
know: You've used a controller with a duration and a curve. For anything a finger can drag, start from its speed instead.
ai: It animates height and width, because that's the obvious way to say it. That runs layout for the whole screen on every frame.
do: Build a bottom sheet that can be dragged, thrown and caught in mid-air. Then record a trace of it on a slow phone.
q: Someone has "reduce motion" turned on. Do you remove all animation?
a: Remove movement: slides, zooms and parallax. Keep a short fade, so the change is still visible. For some people motion causes real nausea, so check the setting everywhere.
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
A few effects are expensive because they need a second picture first: **blur**, large soft **shadows**, clipping to odd shapes, and opacity on a whole group.
A **shader** is a small program that runs for each pixel. If it's compiled when it's first needed, that first animation stutters.
know: A frosted-glass header over a scrolling list is a blur of everything beneath it, on every frame.
ai: It copies a design with three blurs and a group opacity exactly. It looks right in a screenshot, which is all it can check.
do: Turn on "Debug GPU overdraw" in Android's developer options and open five apps. Find the reddest screen in your own app and remove one layer.
q: The main thread takes 3 ms and frames are still late. What's going on?
a: The GPU side is late. The description was finished quickly, but it asks for too many pixels or too many extra passes. Rebuilding less won't help. Drawing less will.
got: You can tell from a trace whether the CPU or the GPU is late, and you fix the right one.
ref: Android: reduce overdraw | https://developer.android.com/topic/performance/rendering/overdraw?hl=en
ref: Android: hardware acceleration | https://developer.android.com/develop/ui/views/graphics/hardware-accel?hl=en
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
ai: It adds a 6 MB library for one function that you could write in ten lines. It doesn't know your size, because nobody told it there was a limit.
do: Open the size report of your release build. Find the three largest things you can explain and one you can't. Remove or replace that one.
q: Your app grows by 200 KB with each release. Nobody notices. How do you stop it?
a: Measure size on every change in the pipeline and fail the build above a budget. A person then has to raise the budget on purpose, with a reason.
got: You know your download size and installed size, and what each large part is for.
ref: Android: reduce your app size | https://developer.android.com/topic/performance/reduce-apk-size?hl=en
ref: Flutter: measuring your app's size | https://docs.flutter.dev/perf/app-size
bars: Where 60 MB goes in an example app | MB
Native libraries | 27 | one copy for each processor type, if you don't split them
Pictures and video | 16 | often one forgotten onboarding film
Compiled code | 11 | yours and your libraries' together
Fonts | 6 | whole families shipped for two weights
